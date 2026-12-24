package v3

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/binary"
	"encoding/json"
	"errors"
	"regexp"
)

var uuidPattern = regexp.MustCompile("^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$")
var slug = regexp.MustCompile("^[a-z0-9][a-z0-9_-]{0,79}$")

func (q *request) entitled(course string) error {
	var marker int
	err := q.row("SELECT 1 FROM v3_grants WHERE learner=? AND course=? FOR SHARE", q.learner, course).Scan(&marker)
	if err == sql.ErrNoRows {
		return forbidden
	}
	return err
}

func (q *request) Resolve(ctx context.Context, course string, revision int, unit, form string, version int) (map[string]bool, error) {
	var raw []byte
	err := q.tx.QueryRowContext(ctx, "SELECT options_json FROM v3_practice WHERE course=? AND revision=? AND unit=? AND form=? AND version=?", course, revision, unit, form, version).Scan(&raw)
	if err != nil {
		return nil, err
	}
	var options map[string]bool
	if json.Unmarshal(raw, &options) != nil {
		return nil, errors.New("invalid practice definition")
	}
	correct := 0
	for choice, ok := range options {
		if choice == "" || len(choice) > 256 {
			return nil, errors.New("invalid practice choice")
		}
		if ok {
			correct++
		}
	}
	if correct != 1 {
		return nil, errors.New("invalid practice scoring")
	}
	return options, nil
}

func ingest(q *request) (response, error) {
	var in struct {
		DeviceID string
		Events   []Event
	}
	if strict(q.body, &in) != nil || len(in.Events) == 0 || len(in.Events) > 100 {
		return nil, bad
	}
	if in.DeviceID != q.device {
		return nil, forbidden
	}
	var seq int64
	// Hold this learner's counter until commit. Auto-increment alone permits
	// a later transaction to become visible before an earlier page boundary.
	if err := q.row("SELECT last_seq FROM v3_learners WHERE id=? FOR UPDATE", q.learner).Scan(&seq); err != nil {
		return nil, err
	}
	receipts := make([]Receipt, 0, len(in.Events))
	granted := map[string]bool{}
	for _, e := range in.Events {
		if !uuidPattern.MatchString(e.ID) || !slug.MatchString(e.Course) || !slug.MatchString(e.Unit) || !slug.MatchString(e.Form) || e.Version <= 0 || e.Revision <= 0 || len(e.Choice) > 256 {
			return nil, bad
		}
		if !granted[e.Course] {
			if err := q.entitled(e.Course); err != nil {
				return nil, err
			}
			granted[e.Course] = true
		}
		result, err := q.record(e, &seq)
		if err != nil {
			return nil, err
		}
		receipts = append(receipts, result)
	}
	if err := q.exec("UPDATE v3_learners SET last_seq=? WHERE id=?", seq, q.learner); err != nil {
		return nil, err
	}
	return reply(map[string]any{"receipts": receipts})
}

func (q *request) record(e Event, seq *int64) (Receipt, error) {
	raw, err := json.Marshal(e)
	if err != nil {
		return Receipt{}, err
	}
	d := digest(raw)
	var old, stored []byte
	err = q.row("SELECT digest,result FROM v3_events WHERE learner=? AND event_id=?", q.learner, e.ID).Scan(&old, &stored)
	result := Receipt{ID: e.ID}
	if err == nil {
		if !bytes.Equal(old, d) {
			q.conflicts++
			result.Status = "conflict"
			return result, nil
		}
		if err = json.Unmarshal(stored, &result); err != nil {
			return result, err
		}
		if result.Status == "accepted" {
			q.duplicates++
			result.Status = "duplicate"
		}
		return result, nil
	}
	if err != sql.ErrNoRows {
		return result, err
	}
	score, err := Grade(q.Context(), q, e)
	switch err {
	case sql.ErrNoRows:
		result.Status = "unknown_version"
	case errInvalidChoice:
		result.Status = "invalid"
	case nil:
		result.Status = "accepted"
		result.Score = &score
	default:
		return result, err
	}
	(*seq)++
	receipt, err := json.Marshal(result)
	if err != nil {
		return result, err
	}
	err = q.exec("INSERT INTO v3_events(learner,device,event_id,seq,digest,payload,result) VALUES (?,?,?,?,?,?,?)", q.learner, q.device, e.ID, *seq, d, string(raw), string(receipt))
	if err == nil && result.Status == "accepted" {
		err = q.exec("INSERT INTO v3_credit(learner,course,unit,form,event_id) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE event_id=event_id", q.learner, e.Course, e.Unit, e.Form, e.ID)
	}
	return result, err
}

func (q *request) cursor(seq int64) string {
	data := binary.BigEndian.AppendUint64(nil, uint64(seq))
	mac := hmac.New(sha256.New, q.CursorKey)
	mac.Write([]byte(q.learner))
	mac.Write(data)
	return b64.EncodeToString(mac.Sum(data))
}

type change struct {
	Event   Event   `json:"event"`
	Receipt Receipt `json:"receipt"`
}

func changes(q *request) (response, error) {
	var after int64
	if token := q.URL.Query().Get("after"); token != "" {
		data := decode64(token, 40)
		if data == nil {
			return nil, problem(410)
		}
		after = int64(binary.BigEndian.Uint64(data))
		if after < 0 || !hmac.Equal([]byte(q.cursor(after)), []byte(token)) {
			return nil, problem(410)
		}
		var high int64
		if err := q.row("SELECT last_seq FROM v3_learners WHERE id=?", q.learner).Scan(&high); err != nil {
			return nil, err
		}
		if after > high {
			return nil, problem(410)
		}
	}
	rows, err := q.tx.QueryContext(q.Context(), "SELECT seq,payload,result FROM v3_events WHERE learner=? AND seq>? ORDER BY seq LIMIT 101", q.learner, after)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	page := []change{}
	more := false
	for rows.Next() {
		if len(page) == 100 {
			more = true
			break
		}
		var c change
		var a, b []byte
		if err = rows.Scan(&after, &a, &b); err != nil {
			return nil, err
		}
		if err = json.Unmarshal(a, &c.Event); err != nil {
			return nil, err
		}
		if err = json.Unmarshal(b, &c.Receipt); err != nil {
			return nil, err
		}
		page = append(page, c)
	}
	if err = rows.Err(); err != nil {
		return nil, err
	}
	return reply(map[string]any{"changes": page, "next": q.cursor(after), "more": more})
}
