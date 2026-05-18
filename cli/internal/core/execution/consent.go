package execution

import "github.com/devdoctor/devdoctor/cli/internal/engine"

type ConsentKey struct {
	RepoIdentity string
	CommandHash  string
	Risk         engine.FixRisk
	Source       CommandSource
}

type ConsentStore interface {
	Approved(key ConsentKey) bool
	Approve(key ConsentKey)
}

type MemoryConsentStore struct {
	approved map[ConsentKey]struct{}
}

func NewMemoryConsentStore() *MemoryConsentStore {
	return &MemoryConsentStore{approved: map[ConsentKey]struct{}{}}
}

func (s *MemoryConsentStore) Approved(key ConsentKey) bool {
	if s == nil {
		return false
	}
	_, ok := s.approved[key]
	return ok
}

func (s *MemoryConsentStore) Approve(key ConsentKey) {
	if s.approved == nil {
		s.approved = map[ConsentKey]struct{}{}
	}
	s.approved[key] = struct{}{}
}
