package main

import (
	"archive/zip"
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/binary"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func fixture(t *testing.T, version string) []byte {
	t.Helper()
	key, err := os.ReadFile("../../scripts/build/chrome/identity.pub")
	if err != nil {
		t.Fatal(err)
	}
	var buf bytes.Buffer
	writer := zip.NewWriter(&buf)
	manifest, _ := writer.Create("manifest.json")
	fmt.Fprintf(manifest, `{"version":%q,"key":%q,"manifest_version":3,"background":{"service_worker":"background.js"}}`, version, strings.TrimSpace(string(key)))
	for _, file := range []string{"background.js", "app.js", "options.html", "popup.html", "offscreen.html", "offscreen.js", "commands.js", "media-reader.js", "layout-editor.content.js"} {
		out, err := writer.Create(file)
		if err != nil {
			t.Fatal(err)
		}
		fmt.Fprint(out, "fixture")
	}
	if err = writer.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestActivate(t *testing.T) {
	if _, err := signingKey(); err != nil {
		t.Fatal(err)
	}
	key, secret, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	root := t.TempDir()
	current := filepath.Join(root, "current")
	if err = os.Mkdir(current, 0700); err != nil {
		t.Fatal(err)
	}
	initial := fixture(t, "0.1.9")
	if err = extract(current, initial, ed25519.Sign(secret, initial), key); err != nil {
		t.Fatal(err)
	}
	stage := func(next, tag string, corrupt bool) {
		payload := fixture(t, next)
		sig := ed25519.Sign(secret, payload)
		if corrupt {
			payload[0] ^= 1
		}
		for name, data := range map[string][]byte{"pending.zip": payload, "pending.sig": sig, "pending.version": []byte(tag)} {
			if err := os.WriteFile(filepath.Join(root, name), data, 0600); err != nil {
				t.Fatal(err)
			}
		}
	}
	for _, tc := range []struct {
		version, tag string
		corrupt      bool
	}{{"0.1.10", "0.1.10", true}, {"0.1.10", "0.1.11", false}, {"0.1.8", "0.1.8", false}} {
		stage(tc.version, tc.tag, tc.corrupt)
		if activate(root, key) == nil {
			t.Fatal("accepted invalid update")
		}
		if version, _ := readVersion(current); version != "0.1.9" {
			t.Fatal("changed current")
		}
	}
	stage("0.1.10", "0.1.10", false)
	if err = activate(root, key); err != nil {
		t.Fatal(err)
	}
	if version, _ := readVersion(current); version != "0.1.10" {
		t.Fatal(version)
	}
	assertCurrentOnly(t, root)
	if err = replace(root, filepath.Join(root, "missing")); !errors.Is(err, os.ErrNotExist) {
		t.Fatal(err)
	}
	if version, _ := readVersion(current); version != "0.1.10" {
		t.Fatal("rollback failed")
	}
	assertCurrentOnly(t, root)
}

func assertCurrentOnly(t *testing.T, root string) {
	t.Helper()
	files, err := os.ReadDir(root)
	if err != nil {
		t.Fatal(err)
	}
	if len(files) != 1 || files[0].Name() != "current" {
		t.Fatalf("unexpected files: %v", files)
	}
}

func TestNativeMessage(t *testing.T) {
	var input bytes.Buffer
	body := []byte(`{"action":"check","version":"1.0.0"}`)
	binary.Write(&input, binary.LittleEndian, uint32(len(body)))
	input.Write(body)
	message, err := readMessage(&input)
	if err != nil || message.Action != "check" || message.Version != "1.0.0" {
		t.Fatal(message, err)
	}
	if _, err = readMessage(strings.NewReader("xxxx")); err == nil {
		t.Fatal("invalid frame")
	}
}

func TestPath(t *testing.T) {
	key, secret, _ := ed25519.GenerateKey(rand.Reader)
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	w.Create("../escape")
	w.Close()
	if extract(t.TempDir(), buf.Bytes(), ed25519.Sign(secret, buf.Bytes()), key) == nil {
		t.Fatal("unsafe path")
	}
}
