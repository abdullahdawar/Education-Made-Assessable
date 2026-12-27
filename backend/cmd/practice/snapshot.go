package main

import (
	"crypto/sha256"
	"io"
	"os"
)

const blockSize = 64 << 10

type snapshot struct {
	disk           *os.File
	offset, length int64
	hashes         [][sha256.Size]byte
}

// Copy from the exact slice already checked by verify, never reopen the source.
func freeze(disk *os.File, data []byte) (snapshot, error) {
	offset, err := disk.Seek(0, io.SeekCurrent)
	if err != nil {
		return snapshot{}, err
	}
	s := snapshot{disk: disk, offset: offset, length: int64(len(data))}
	for len(data) > 0 {
		n := min(blockSize, len(data))
		s.hashes = append(s.hashes, sha256.Sum256(data[:n]))
		if _, err = disk.Write(data[:n]); err != nil {
			return snapshot{}, err
		}
		data = data[n:]
	}
	return s, nil
}

// Per-request buffer. Only copy verified bytes from this same private block.
// A short read or corruption aborts the response before any bad bytes escape.
type checkedReader struct {
	snapshot
	buf    [blockSize]byte
	cached int64 // one-based block index
	failed bool
}

func (r *checkedReader) ReadAt(p []byte, off int64) (int, error) {
	n := 0
	for len(p) > 0 {
		if off < 0 || off >= r.length {
			return n, io.EOF
		}
		index := off / blockSize
		start := index * blockSize
		block := r.buf[:min(int64(blockSize), r.length-start)]
		if r.cached != index+1 {
			r.cached = 0
			if _, e := r.disk.ReadAt(block, r.offset+start); e != nil || sha256.Sum256(block) != r.hashes[index] {
				r.failed = true
				return n, invalid
			}
			r.cached = index + 1
		}
		count := copy(p, block[off-start:])
		off += int64(count)
		n += count
		p = p[count:]
	}
	return n, nil
}
