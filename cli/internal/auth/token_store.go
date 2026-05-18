package auth

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"runtime"
)

type Session struct {
	Token           string `json:"token"`
	APIURL          string `json:"api_url"`
	UserID          string `json:"user_id,omitempty"`
	Email           string `json:"email,omitempty"`
	LinkedOrgID     string `json:"linked_org_id,omitempty"`
	LinkedProjectID string `json:"linked_project_id,omitempty"`
	TokenPrefix     string `json:"token_prefix,omitempty"`
}

type TokenStore interface {
	Load() (string, error)
	Save(token string) error
	Clear() error
	LoadSession() (Session, error)
	SaveSession(session Session) error
}

type MemoryTokenStore struct {
	session Session
}

func (s *MemoryTokenStore) Load() (string, error) {
	return s.session.Token, nil
}

func (s *MemoryTokenStore) Save(token string) error {
	s.session.Token = token
	return nil
}

func (s *MemoryTokenStore) Clear() error {
	s.session = Session{}
	return nil
}

func (s *MemoryTokenStore) LoadSession() (Session, error) {
	return s.session, nil
}

func (s *MemoryTokenStore) SaveSession(session Session) error {
	s.session = session
	return nil
}

type FileTokenStore struct {
	path string
}

func NewDefaultFileTokenStore() (FileTokenStore, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return FileTokenStore{}, err
	}
	return FileTokenStore{
		path: filepath.Join(dir, "devdoctor", "auth.json"),
	}, nil
}

func (s FileTokenStore) Path() string {
	return s.path
}

func (s FileTokenStore) Load() (string, error) {
	session, err := s.LoadSession()
	if err != nil {
		return "", err
	}
	return session.Token, nil
}

func (s FileTokenStore) Save(token string) error {
	session, err := s.LoadSession()
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	session.Token = token
	return s.SaveSession(session)
}

func (s FileTokenStore) Clear() error {
	if err := os.Remove(s.path); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return nil
}

func (s FileTokenStore) LoadSession() (Session, error) {
	data, err := os.ReadFile(s.path)
	if err != nil {
		return Session{}, err
	}
	var session Session
	if err := json.Unmarshal(data, &session); err != nil {
		return Session{}, err
	}
	return session, nil
}

func (s FileTokenStore) SaveSession(session Session) error {
	if err := os.MkdirAll(filepath.Dir(s.path), 0o700); err != nil {
		return err
	}
	data, err := json.MarshalIndent(session, "", "  ")
	if err != nil {
		return err
	}
	return writeUserOnlyFile(s.path, data)
}

func LoadDefaultSession() (Session, error) {
	store, err := NewDefaultFileTokenStore()
	if err != nil {
		return Session{}, err
	}
	return store.LoadSession()
}

func writeUserOnlyFile(path string, data []byte) error {
	flag := os.O_WRONLY | os.O_CREATE | os.O_TRUNC
	file, err := os.OpenFile(path, flag, 0o600)
	if err != nil {
		return err
	}
	defer file.Close()
	if runtime.GOOS != "windows" {
		if err := file.Chmod(0o600); err != nil {
			return err
		}
	}
	_, err = file.Write(data)
	return err
}

