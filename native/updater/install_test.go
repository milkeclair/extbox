package main

import (
	"crypto/ed25519"
	"crypto/rand"
	"os"
	"path/filepath"
	"testing"
)

func TestInitialInstall(t *testing.T) {
	public, private, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	root := t.TempDir()
	current := filepath.Join(root, "current")
	first := fixture(t, "0.1.14")
	signature := ed25519.Sign(private, first)

	if err = installArchive(root, first, nil, public); err == nil {
		t.Fatal("accepted unsigned payload")
	}
	if _, err = os.Stat(current); !os.IsNotExist(err) {
		t.Fatal("installed unverified files")
	}

	if err = installArchive(root, first, signature, public); err != nil {
		t.Fatal(err)
	}
	if version, _ := readVersion(current); version != "0.1.14" {
		t.Fatal(version)
	}
	next := fixture(t, "0.1.15")
	if err = installArchive(root, next, ed25519.Sign(private, next), public); err != nil {
		t.Fatal(err)
	}
	if err = installArchive(root, first, signature, public); err != nil {
		t.Fatal(err)
	}
	if version, _ := readVersion(current); version != "0.1.15" {
		t.Fatal("downgraded existing install")
	}
}
