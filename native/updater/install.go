package main

import (
	"crypto/ed25519"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func install(config, root string) error {
	if err := installBundle(root, bundle); err != nil {
		return err
	}
	current := filepath.Join(root, "current")
	executable, err := os.Executable()
	if err != nil {
		return err
	}
	content, err := os.ReadFile(executable)
	if err != nil {
		return err
	}
	host := filepath.Join(root, "updater")
	if runtime.GOOS == "windows" {
		host += ".exe"
	}
	if err = os.WriteFile(host, content, 0700); err != nil {
		return err
	}
	if err = register(config, root, host); err != nil {
		return err
	}
	fmt.Println(current)
	switch runtime.GOOS {
	case "darwin":
		return exec.Command("/usr/bin/open", "-R", current).Run()
	case "windows":
		return exec.Command("explorer.exe", "/select,", current).Start()
	default:
		return exec.Command("xdg-open", root).Start()
	}
}

func installBundle(root string, files fs.FS) error {
	key, err := signingKey()
	if err != nil {
		return err
	}
	archive, err := fs.ReadFile(files, "payload/chrome.zip")
	if err != nil {
		return err
	}
	signature, err := fs.ReadFile(files, "payload/chrome.zip.sig")
	if err != nil {
		return err
	}
	return installArchive(root, archive, signature, key)
}

func installArchive(root string, archive, signature []byte, key ed25519.PublicKey) error {
	if err := os.MkdirAll(root, 0700); err != nil {
		return err
	}
	stage, err := os.MkdirTemp(root, "initial-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(stage)
	if err = extract(stage, archive, signature, key); err != nil {
		return err
	}
	next, err := readVersion(stage)
	if err != nil {
		return err
	}
	current := filepath.Join(root, "current")
	if _, err = os.Stat(current); os.IsNotExist(err) {
		return os.Rename(stage, current)
	} else if err != nil {
		return err
	}
	newer, err := isNewer(root, next)
	if err != nil {
		return err
	}
	if newer {
		return replace(root, stage)
	}
	return nil
}

func register(config, root, host string) error {
	location := root
	switch runtime.GOOS {
	case "darwin":
		location = filepath.Join(config, "Google", "Chrome", "NativeMessagingHosts")
	case "linux":
		location = filepath.Join(config, "google-chrome", "NativeMessagingHosts")
	case "windows":
	default:
		return errors.New("unsupported system")
	}
	if err := os.MkdirAll(location, 0700); err != nil {
		return err
	}
	manifest, err := json.Marshal(map[string]interface{}{
		"name": hostName, "description": "Extbox updater", "path": host, "type": "stdio", "allowed_origins": []string{origin},
	})
	if err != nil {
		return err
	}
	file := filepath.Join(location, hostName+".json")
	if err = os.WriteFile(file, manifest, 0600); err != nil {
		return err
	}
	if runtime.GOOS == "windows" {
		return exec.Command("reg.exe", "add", `HKCU\Software\Google\Chrome\NativeMessagingHosts\`+hostName, "/ve", "/t", "REG_SZ", "/d", file, "/f").Run()
	}
	return nil
}
