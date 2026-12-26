package main

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"github.com/abdullahdawar/Education-Made-Assessable/backend/internal/v3"
	"github.com/go-sql-driver/mysql"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"syscall"
	"testing"
	"time"
)

// Exercise the real main in a child with only this drill's ephemeral CA.
// Darwin's platform verifier cannot use SSL_CERT_FILE for the stock binary.
func TestDrillChild(t *testing.T) {
	if os.Getenv("EMA_DRILL_CHILD") != "1" {
		t.Skip()
	}
	roots := x509.NewCertPool()
	b, e := os.ReadFile("ca.pem")
	if e != nil || !roots.AppendCertsFromPEM(b) {
		t.Fatal("fixture CA")
	}
	x509.SetFallbackRoots(roots)
	main()
}

func TestIndependentRecovery(t *testing.T) {
	base := os.Getenv("EMA_PAIR_DIR")
	if base == "" {
		t.Skip("use recovery-drill.sh")
	}
	if !strings.HasPrefix(base, "dr.") || filepath.Base(base) != base {
		t.Fatal("invalid fixture")
	}
	must := func(e error) {
		t.Helper()
		if e != nil {
			t.Fatal(e)
		}
	}
	dir, e := filepath.Abs("../../../output/local/" + base)
	must(e)
	read := func(file string) []byte { b, e := os.ReadFile(file); must(e); return b }
	write := func(file string, b []byte) { must(os.WriteFile(file, b, 0600)) }
	encode := func(v any) []byte { b, e := json.Marshal(v); must(e); return b }
	hash := func(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }
	random := func() []byte { b := make([]byte, 32); _, e := rand.Read(b); must(e); return b }
	raw := base64.RawURLEncoding.EncodeToString
	cursor := raw(random())
	roots := x509.NewCertPool()
	if !roots.AppendCertsFromPEM(read(dir + "/ca.pem")) {
		t.Fatal("CA")
	}
	httpc := &http.Client{Transport: &http.Transport{TLSClientConfig: &tls.Config{RootCAs: roots, MinVersion: tls.VersionTLS12}}, Timeout: 2 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	const url = "https://127.0.0.1:8393"
	type instance struct {
		db                   *sql.DB
		path, id, addr, pass string
	}
	open := func(side string) instance {
		path := dir + "/" + side
		pass := strings.Split(strings.Split(string(read(path+"/client.cnf")), "password=")[1], "\n")[0]
		d := mysql.NewConfig()
		d.User = "root"
		d.Passwd = pass
		d.Net = "unix"
		d.Addr = path + "/s"
		d.DBName = "ema_v3_test"
		connector, e := mysql.NewConnector(d)
		must(e)
		db := sql.OpenDB(connector)
		t.Cleanup(func() { db.Close() })
		var id, data, addr, host string
		var secure bool
		must(db.QueryRow("SELECT @@server_uuid,@@datadir,@@port,@@bind_address,@@require_secure_transport").Scan(&id, &data, &addr, &host, &secure))
		if filepath.Clean(data) != path+"/db" || host != "127.0.0.1" || !secure {
			t.Fatal("wrong database")
		}
		return instance{db, path, id, host + ":" + addr, rand.Text()}
	}
	a, b := open("a"), open("b")
	if a.id == b.id || a.addr == b.addr {
		t.Fatal("instances not independent")
	}
	var count int
	must(b.db.QueryRow("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()").Scan(&count))
	if count != 0 {
		t.Fatal("target not empty")
	}
	t.Log("distinct TLS-required loopback instances, empty target confirmed")
	role := func(x instance) {
		if _, e := x.db.Exec("CREATE USER 'device_qa'@'127.0.0.1' IDENTIFIED BY '" + x.pass + "' REQUIRE SSL"); e != nil {
			t.Fatal("runtime identity")
		}
		grantFixture(t, x.db, "ema_v3_test", "'device_qa'@'127.0.0.1'")
	}
	role(a)
	p := fixturePolicy(t, a.path)
	policyBytes := encode(p)
	write(a.path+"/policy", policyBytes)
	var manifest v3.Manifest
	must(json.Unmarshal(p.Releases[0].Manifest, &manifest))
	digest := manifest.Files[0].SHA256
	blob := read(a.path + "/" + digest)
	if hash(blob) != digest || hash(p.Releases[0].Manifest) != p.Active[manifest.Course].FullDigest {
		t.Fatal("source digest")
	}
	const learner = "10000000-0000-4000-8000-000000000001"
	admin := [16]byte{1}
	for _, stmt := range []string{"INSERT INTO v3_learners(id) VALUES('" + learner + "')", "INSERT INTO v3_grants VALUES('" + learner + "','g1-science')", "INSERT INTO v3_membership VALUES('" + learner + "',1)", `INSERT INTO v3_practice VALUES('g1-science',1,'light','a',1,'{"A":true,"B":false}')`} {
		_, e = a.db.Exec(stmt)
		must(e)
	}
	_, e = a.db.Exec("INSERT INTO v3_staff VALUES(?,1,'institution_admin')", admin[:])
	must(e)
	// No external identity is authenticated by this drill. These principals are fixtures.
	operatorPassword := rand.Text()
	if _, e := a.db.Exec("CREATE USER 'staff_qa'@'localhost' IDENTIFIED BY '" + operatorPassword + "'"); e != nil {
		t.Fatal("operator role")
	}
	for table, rights := range map[string]string{"staff": "SELECT", "membership": "SELECT", "assignments": "SELECT", "invites": "INSERT", "devices": "SELECT, UPDATE (revoked)"} {
		_, e = a.db.Exec("GRANT " + rights + " ON ema_v3_test.v3_" + table + " TO 'staff_qa'@'localhost'")
		must(e)
	}
	staff, e := sql.Open("mysql", "staff_qa:"+operatorPassword+"@unix("+a.path+"/s)/ema_v3_test")
	must(e)
	defer staff.Close()
	op, e := v3.NewStaffService(staff, 10)
	must(e)
	if code, e := op.Invite(t.Context(), [16]byte{2}, learner); e == nil || code != "" {
		t.Fatal("unknown principal allowed")
	}
	start := func(x instance) func() {
		env := []string{"EMA_V3_ENV=test", "EMA_V3_DB_ADDRESS=" + x.addr, "EMA_V3_DB_USER=device_qa", "EMA_V3_DB_PASSWORD=" + x.pass, "EMA_V3_CURSOR_KEY=" + cursor, "EMA_V3_CERT=" + dir + "/api.pem", "EMA_V3_TLS_KEY=" + dir + "/api.key", "EMA_V3_STORE=" + x.path, "EMA_V3_POLICY=" + x.path + "/policy", "GOMAXPROCS=2"}
		ctx, cancel := context.WithTimeout(t.Context(), 15*time.Second)
		t.Cleanup(cancel)
		cmd := exec.CommandContext(ctx, dir+"/service")
		if runtime.GOOS == "darwin" {
			if x.id == a.id {
				conn, err := net.Listen("tcp", "127.0.0.1:8393")
				must(err)
				must(conn.Close())
				cmd.Dir = dir
				cmd.Env = env
				if e := cmd.Run(); e == nil || cmd.ProcessState.ExitCode() != 1 {
					t.Fatal("expected stock rejection")
				}
				t.Log("stock binary refused untrusted fixture configuration")
			}
			cmd = exec.Command(os.Args[0], "-test.run=^TestDrillChild$")
			env = append(env, "EMA_DRILL_CHILD=1", "GODEBUG=x509usefallbackroots=1")
		} else {
			env = append(env, "SSL_CERT_FILE="+dir+"/ca.pem")
		}
		cmd.Dir = dir
		cmd.Env = env
		must(cmd.Start())
		done := make(chan error, 1)
		go func() { done <- cmd.Wait() }()
		var once sync.Once
		stop := func() {
			once.Do(func() {
				httpc.CloseIdleConnections()
				if cmd.Process.Signal(syscall.SIGTERM) != nil {
					return
				}
				select {
				case e := <-done:
					if e != nil {
						t.Error("child exit")
					}
				case <-time.After(5 * time.Second):
					cmd.Process.Kill()
					<-done
					t.Error("shutdown timeout")
				}
			})
		}
		t.Cleanup(stop)
		for range 80 {
			select {
			case <-done:
				t.Fatal("service exited before readiness")
			default:
			}
			res, e := httpc.Get(url + "/readyz")
			if e == nil {
				res.Body.Close()
				if res.StatusCode == 204 {
					return stop
				}
			}
			time.Sleep(100 * time.Millisecond)
		}
		t.Fatal("readiness timeout")
		return stop
	}
	stop := start(a)
	type device struct {
		token, id string
		key       ed25519.PrivateKey
	}
	call := func(d device, path string, in any, want int, nonce string) []byte {
		t.Helper()
		method := "GET"
		var data []byte
		if in != nil {
			method = "POST"
			data = encode(in)
		}
		uri := "/api/v3/" + path
		req, e := http.NewRequest(method, url+uri, bytes.NewReader(data))
		must(e)
		req.Header.Set("Origin", "capacitor://localhost")
		if in != nil {
			req.Header.Set("Content-Type", "application/json")
		}
		if d.token != "" {
			if nonce == "" {
				nonce = raw(random())
			}
			msg := strings.Join([]string{"ema-v3", method, uri, hash([]byte(d.token)), nonce, hash(data)}, "\n")
			req.Header.Set("Authorization", "Bearer "+d.token)
			req.Header.Set("X-Nonce", nonce)
			req.Header.Set("X-Proof", raw(ed25519.Sign(d.key, []byte(msg))))
		}
		res, e := httpc.Do(req)
		must(e)
		defer res.Body.Close()
		if res.StatusCode != want {
			t.Fatalf("%s got %d expected %d", path, res.StatusCode, want)
		}
		data, e = io.ReadAll(res.Body)
		must(e)
		return data
	}
	type fields = map[string]string
	onboard := func() (device, fields) {
		code, e := op.Invite(t.Context(), admin, learner)
		must(e)
		pub, key, e := ed25519.GenerateKey(rand.Reader)
		must(e)
		invite := fields{"enrollmentCode": code, "devicePublicKey": raw(pub)}
		var session v3.Session
		must(json.Unmarshal(call(device{}, "sessions", invite, 200, ""), &session))
		d := device{token: session.AccessToken, key: key}
		var reg fields
		must(json.Unmarshal(call(d, "devices", fields{"platform": "ios", "publicKey": raw(pub)}, 200, ""), &reg))
		d.id = reg["deviceId"]
		call(d, "devices/verify", fields{"deviceId": d.id, "signature": raw(ed25519.Sign(key, []byte("verify\n"+d.id+"\n"+reg["challenge"])))}, 200, "")
		return d, invite
	}
	active, spent := onboard()
	lost, _ := onboard()
	must(op.Revoke(t.Context(), admin, learner, lost.id))
	call(lost, "changes", nil, 401, "")
	syncEvent := func(i int, status string) {
		event := v3.Event{ID: fmt.Sprintf("20000000-0000-4000-8000-%012d", i), Course: manifest.Course, Revision: 1, Unit: "light", Form: "a", Version: 1, Choice: "A"}
		var result struct{ Receipts []v3.Receipt }
		must(json.Unmarshal(call(active, "sync", map[string]any{"deviceId": active.id, "events": []v3.Event{event}}, 200, ""), &result))
		if len(result.Receipts) != 1 {
			t.Fatal("receipt count")
		}
		r := result.Receipts[0]
		if r.ID != event.ID || r.Status != status || r.Score == nil || *r.Score != 1 {
			t.Fatal("receipt mismatch")
		}
	}
	syncEvent(1, "accepted")
	nonce := raw(random())
	page := call(active, "changes", nil, 200, nonce)
	stop()
	dump, e := exec.Command("mysqldump", "--defaults-file="+a.path+"/client.cnf", "--no-login-paths", "--single-transaction", "--no-tablespaces", "--set-gtid-purged=OFF", "ema_v3_test").Output()
	must(e)
	type snapshot struct{ SQL, Policy, Blob []byte }
	block, e := aes.NewCipher(random())
	must(e)
	box, e := cipher.NewGCMWithRandomNonce(block)
	must(e)
	aad := []byte("ema_v3_test/" + a.id)
	sealed := box.Seal(nil, nil, encode(snapshot{dump, policyBytes, blob}), aad)
	sealed[0] ^= 1
	if _, e = box.Open(nil, nil, sealed, aad); e == nil {
		t.Fatal("tamper accepted")
	}
	sealed[0] ^= 1
	began := time.Now()
	data, e := box.Open(nil, nil, sealed, aad)
	must(e)
	var snap snapshot
	must(json.Unmarshal(data, &snap))
	if hash(snap.Policy) != hash(policyBytes) || hash(snap.Blob) != digest {
		t.Fatal("recovery set mismatch")
	}
	write(b.path+"/policy", snap.Policy)
	write(b.path+"/"+digest, snap.Blob)
	restore := exec.Command("mysql", "--defaults-file="+b.path+"/client.cnf", "--no-login-paths", "ema_v3_test")
	restore.Stdin = bytes.NewReader(snap.SQL)
	must(restore.Run())
	role(b)
	stopB := start(b)
	readyTime := time.Since(began)
	call(device{}, "sessions", spent, 401, "")
	call(lost, "changes", nil, 401, "")
	call(active, "changes", nil, 409, nonce)
	if !bytes.Equal(page, call(active, "changes", nil, 200, "")) {
		t.Fatal("feed or cursor changed")
	}
	if hash(call(active, "blobs/"+digest, nil, 200, "")) != digest {
		t.Fatal("restored package")
	}
	syncEvent(1, "duplicate")
	syncEvent(2, "accepted")
	var seq, events, credits, revoked int
	must(b.db.QueryRow("SELECT last_seq,(SELECT COUNT(*) FROM v3_events),(SELECT COUNT(*) FROM v3_credit),(SELECT COUNT(*) FROM v3_devices WHERE revoked=1) FROM v3_learners WHERE id=?", learner).Scan(&seq, &events, &credits, &revoked))
	if seq != 2 || events != 2 || credits != 1 || revoked != 1 {
		t.Fatal("reconciliation")
	}
	if _, e = b.db.Exec("UPDATE v3_events SET seq=seq WHERE seq=1"); e == nil {
		t.Fatal("immutable trigger absent")
	}
	t.Logf("authenticated restore to ready=%s reconciled=%s policy=%s blob=%s", readyTime, time.Since(began), hash(policyBytes), digest)
	t.Log("tamper, unknown principal, consumed invitation, revoked device and nonce replay denied; feed unchanged; duplicate then next event, sequence=2 credit=1 revoked=1")
	stopB()
}
