package main

import (
	"crypto/ed25519"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const releases = "https://github.com/milkeclair/extbox/releases/download/"
const latest = "https://api.github.com/repos/milkeclair/extbox/releases/latest"

func download(url string, limit int64) ([]byte, error) {
	client := http.Client{Timeout: 90 * time.Second}
	response, err := client.Get(url)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d", response.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(response.Body, limit+1))
	if int64(len(data)) > limit {
		return nil, errors.New("download too large")
	}
	return data, err
}

func prepare(root string) (bool, error) {
	data, err := download(latest, 1<<20)
	if err != nil {
		return false, err
	}
	var release struct {
		Tag        string `json:"tag_name"`
		Immutable  bool
		Draft      bool
		Prerelease bool
	}
	if err = json.Unmarshal(data, &release); err != nil {
		return false, err
	}
	next := strings.TrimPrefix(release.Tag, "v")
	if !release.Immutable || release.Draft || release.Prerelease || release.Tag != "v"+next {
		return false, errors.New("invalid release")
	}
	newer, err := isNewer(root, next)
	if err != nil || !newer {
		return false, err
	}
	url := releases + release.Tag + "/extbox-" + next + "-chrome.zip"
	signature, err := download(url+".sig", ed25519.SignatureSize)
	if err != nil {
		return false, err
	}
	archive, err := download(url, maxArchive)
	if err != nil {
		return false, err
	}
	key, err := signingKey()
	if err != nil {
		return false, err
	}
	if !ed25519.Verify(key, archive, signature) {
		return false, errors.New("invalid signature")
	}
	if err = os.WriteFile(filepath.Join(root, "pending.zip"), archive, 0600); err != nil {
		return false, err
	}
	if err = os.WriteFile(filepath.Join(root, "pending.sig"), signature, 0600); err != nil {
		return false, err
	}
	return true, os.WriteFile(filepath.Join(root, "pending.version"), []byte(next), 0600)
}

func isNewer(root, next string) (bool, error) {
	current, err := readVersion(filepath.Join(root, "current"))
	if err != nil {
		return false, err
	}
	old, err := version(current)
	if err != nil {
		return false, err
	}
	target, err := version(next)
	return target > old, err
}

func activate(root string, key ed25519.PublicKey) error {
	archive, err := os.ReadFile(filepath.Join(root, "pending.zip"))
	if err != nil {
		return err
	}
	signature, err := os.ReadFile(filepath.Join(root, "pending.sig"))
	if err != nil {
		return err
	}
	tag, err := os.ReadFile(filepath.Join(root, "pending.version"))
	if err != nil {
		return err
	}
	stage, err := os.MkdirTemp(root, "stage-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(stage)
	if err = extract(stage, archive, signature, key); err != nil {
		return err
	}
	next, err := readVersion(stage)
	if err != nil || next != string(tag) {
		return errors.New("release mismatch")
	}
	newer, err := isNewer(root, next)
	if err != nil || !newer {
		return errors.New("update not newer")
	}
	if err = replace(root, stage); err != nil {
		return err
	}
	for _, name := range []string{"pending.zip", "pending.sig", "pending.version"} {
		os.Remove(filepath.Join(root, name))
	}
	return nil
}

func replace(root, stage string) error {
	current := filepath.Join(root, "current")
	backup := stage + ".old"
	if err := os.Rename(current, backup); err != nil {
		return err
	}
	if err := os.Rename(stage, current); err != nil {
		return errors.Join(err, os.Rename(backup, current))
	}
	// 差し替え後の掃除に失敗しても、新版の再読み込みは続ける。
	if err := os.RemoveAll(backup); err != nil {
		fmt.Fprintln(os.Stderr, err)
	}
	return nil
}
