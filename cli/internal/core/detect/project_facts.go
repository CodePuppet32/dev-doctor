package detect

import (
	"fmt"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type Workspace struct {
	RepoRoot    string
	ProfileName string
	ProfileRoot string
}

func (w Workspace) Root() string {
	if w.ProfileRoot != "" {
		return w.ProfileRoot
	}
	return w.RepoRoot
}

type ProjectFact struct {
	Key         string             `json:"key"`
	Value       any                `json:"value"`
	ProviderID  string             `json:"provider_id,omitempty"`
	Sensitivity engine.Sensitivity `json:"sensitivity"`
}

type Facts struct {
	items map[string]ProjectFact
}

func NewFacts() Facts {
	return Facts{items: map[string]ProjectFact{}}
}

func (f *Facts) Add(fact ProjectFact) {
	if f.items == nil {
		f.items = map[string]ProjectFact{}
	}
	f.items[fact.Key] = fact
}

func (f Facts) Get(key string) (ProjectFact, bool) {
	fact, ok := f.items[key]
	return fact, ok
}

func (f Facts) String(key string) (string, bool) {
	fact, ok := f.Get(key)
	if !ok || fact.Value == nil {
		return "", false
	}
	value, ok := fact.Value.(string)
	return value, ok
}

func (f Facts) Bool(key string) bool {
	fact, ok := f.Get(key)
	if !ok || fact.Value == nil {
		return false
	}
	value, ok := fact.Value.(bool)
	return ok && value
}

func (f Facts) Strings(key string) []string {
	fact, ok := f.Get(key)
	if !ok || fact.Value == nil {
		return nil
	}
	switch value := fact.Value.(type) {
	case []string:
		return append([]string(nil), value...)
	case []any:
		out := make([]string, 0, len(value))
		for _, item := range value {
			out = append(out, fmt.Sprint(item))
		}
		return out
	default:
		return nil
	}
}

func (f Facts) All() []ProjectFact {
	keys := make([]string, 0, len(f.items))
	for key := range f.items {
		keys = append(keys, key)
	}
	sort.Strings(keys)

	out := make([]ProjectFact, 0, len(keys))
	for _, key := range keys {
		out = append(out, f.items[key])
	}
	return out
}
