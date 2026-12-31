package main

import (
	"archive/zip"
	"bytes"
	"crypto/ed25519"
	"crypto/sha256"
	"crypto/x509"
	"embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
)

const extensionID = "gkeaophophloecknpnhlpbgkifeankoj"
const maxArchive = 64 << 20
const maxExpanded = 256 << 20

//go:embed payload
var bundle embed.FS

var versionPattern = regexp.MustCompile(`^(0|[1-9][0-9]{0,4})\.(0|[1-9][0-9]{0,4})\.(0|[1-9][0-9]{0,4})$`)

func version(value string) (uint64, error) {
	if !versionPattern.MatchString(value) {
		return 0, errors.New("invalid version")
	}
	var n uint64
	for _, part := range strings.Split(value, ".") {
		component, err := strconv.ParseUint(part, 10, 16)
		if err != nil {
			return 0, err
		}
		n = n<<16 | component
	}
	return n, nil
}

func signingKey() (ed25519.PublicKey, error) {
	publicPEM, err := bundle.ReadFile("payload/signing.pub")
	if err != nil {
		return nil, err
	}
	block, _ := pem.Decode(publicPEM)
	if block == nil {
		return nil, errors.New("missing public key")
	}
	key, err := x509.ParsePKIXPublicKey(block.Bytes)
	if err != nil {
		return nil, err
	}
	public, ok := key.(ed25519.PublicKey)
	if !ok {
		return nil, errors.New("invalid verification key")
	}
	return public, nil
}

func readVersion(dir string) (string, error) {
	data, err := os.ReadFile(filepath.Join(dir, "manifest.json"))
	if err != nil {
		return "", err
	}
	var info struct {
		Version    string
		Key        string
		Manifest   int `json:"manifest_version"`
		Background struct {
			Worker string `json:"service_worker"`
		}
	}
	if err = json.Unmarshal(data, &info); err != nil {
		return "", err
	}
	key, err := base64.StdEncoding.DecodeString(info.Key)
	if err != nil {
		return "", err
	}
	digest := sha256.Sum256(key)
	id := strings.Map(func(r rune) rune { return 'a' + rune(strings.IndexRune("0123456789abcdef", r)) }, hex.EncodeToString(digest[:16]))
	if id != extensionID || info.Manifest != 3 || info.Background.Worker != "background.js" {
		return "", errors.New("unexpected extension")
	}
	for _, name := range []string{"background.js", "app.js", "options.html", "popup.html", "offscreen.html", "offscreen.js", "commands.js", "media-reader.js", "layout-editor.content.js"} {
		stat, err := os.Lstat(filepath.Join(dir, name))
		if err != nil || !stat.Mode().IsRegular() || stat.Size() == 0 {
			return "", fmt.Errorf("invalid entry %s", name)
		}
	}
	_, err = version(info.Version)
	return info.Version, err
}

func extract(dir string, archive, signature []byte, key ed25519.PublicKey) error {
	if len(archive) > maxArchive || !ed25519.Verify(key, archive, signature) {
		return errors.New("invalid signature")
	}
	reader, err := zip.NewReader(bytes.NewReader(archive), int64(len(archive)))
	if err != nil {
		return err
	}
	var remaining uint64 = maxExpanded
	for _, entry := range reader.File {
		// ビルド出力は直下の通常ファイルだけで、サブディレクトリやリンクを含まない。
		if !entry.Mode().IsRegular() || !filepath.IsLocal(entry.Name) || strings.ContainsAny(entry.Name, "/\\:") || entry.UncompressedSize64 > remaining {
			return errors.New("invalid archive entry")
		}
		remaining -= entry.UncompressedSize64
		if err = extractFile(dir, entry); err != nil {
			return err
		}
	}
	return nil
}

func extractFile(dir string, entry *zip.File) error {
	in, err := entry.Open()
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(filepath.Join(dir, entry.Name), os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, err = io.Copy(out, io.LimitReader(in, int64(entry.UncompressedSize64)+1))
	return errors.Join(err, out.Close())
}
