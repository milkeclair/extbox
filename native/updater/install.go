package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func install(config, root, source string) error {
	if _, err := readVersion(source); err != nil {
		return err
	}
	if err := os.MkdirAll(root, 0700); err != nil {
		return err
	}
	stage, err := os.MkdirTemp(root, "initial-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(stage)
	if err = os.CopyFS(stage, os.DirFS(source)); err != nil {
		return err
	}
	current := filepath.Join(root, "current")
	if _, err = os.Stat(current); err == nil {
		running, err := readVersion(current)
		if err != nil {
			return err
		}
		next, err := readVersion(stage)
		if err != nil || running != next {
			return errors.New("already installed; use automatic updates")
		}
	} else if os.IsNotExist(err) {
		if err = os.Rename(stage, current); err != nil {
			return err
		}
	} else {
		return err
	}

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
