package main

import (
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

const hostName = "com.milkeclair.extbox"
const origin = "chrome-extension://" + extensionID + "/"

type request struct {
	Action  string `json:"action"`
	Version string `json:"version"`
}
type reply struct {
	Status string `json:"status"`
}

func readMessage(input io.Reader) (request, error) {
	var length uint32
	var message request
	if err := binary.Read(input, binary.LittleEndian, &length); err != nil {
		return message, err
	}
	if length == 0 || length > 4096 {
		return message, errors.New("invalid message length")
	}
	data := make([]byte, length)
	if _, err := io.ReadFull(input, data); err != nil {
		return message, err
	}
	err := json.Unmarshal(data, &message)
	return message, err
}

func respond(output io.Writer, status string) error {
	data, err := json.Marshal(reply{status})
	if err != nil {
		return err
	}
	if err = binary.Write(output, binary.LittleEndian, uint32(len(data))); err != nil {
		return err
	}
	_, err = output.Write(data)
	return err
}

func handle(root string, message request) (string, error) {
	current, err := readVersion(filepath.Join(root, "current"))
	if err != nil {
		return "", err
	}
	if current != message.Version {
		return "different", nil
	}

	switch message.Action {
	case "check":
		available, err := prepare(root)
		if err != nil {
			return "", err
		}
		if available {
			return "ready", nil
		}
		return "current", nil
	case "activate":
		key, err := signingKey()
		if err != nil {
			return "", err
		}
		if err = activate(root, key); err != nil {
			return "", err
		}
		return "reload", nil
	default:
		return "", errors.New("unsupported action")
	}
}

func run() error {
	config, err := os.UserConfigDir()
	if err != nil {
		return err
	}
	root := filepath.Join(config, "Extbox", "Chrome")
	if len(os.Args) == 3 && os.Args[1] == "install" {
		return install(config, root, os.Args[2])
	}
	if len(os.Args) < 2 || os.Args[1] != origin {
		return errors.New("usage: updater install <dist/chrome>")
	}
	message, err := readMessage(os.Stdin)
	if err != nil {
		return err
	}
	status, err := handle(root, message)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		return respond(os.Stdout, "failed")
	}
	return respond(os.Stdout, status)
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
