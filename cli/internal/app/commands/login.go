package commands

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	cliauth "github.com/devdoctor/devdoctor/cli/internal/auth"
	"github.com/spf13/cobra"
)

type deviceStartResponse struct {
	DeviceCode              string `json:"device_code"`
	UserCode                string `json:"user_code"`
	VerificationURI         string `json:"verification_uri"`
	VerificationURIComplete string `json:"verification_uri_complete"`
	ExpiresIn               int    `json:"expires_in"`
	Interval                int    `json:"interval"`
}

type devicePollResponse struct {
	Status      string   `json:"status"`
	AccessToken string   `json:"access_token"`
	TokenType   string   `json:"token_type"`
	ExpiresIn   int      `json:"expires_in"`
	Scopes      []string `json:"scopes"`
}

type whoamiResponse struct {
	Actor struct {
		ActorType   string   `json:"actor_type"`
		ActorID     string   `json:"actor_id"`
		AuthMethod  string   `json:"auth_method"`
		TokenPrefix string   `json:"token_prefix"`
		Scopes      []string `json:"scopes"`
		Memberships []struct {
			OrgID string `json:"org_id"`
			Role  string `json:"role"`
		} `json:"memberships"`
	} `json:"actor"`
	User *struct {
		ID    string `json:"id"`
		Email string `json:"email"`
	} `json:"user"`
}

func newLoginCommand() *cobra.Command {
	var apiURL string
	var timeout time.Duration
	cmd := &cobra.Command{
		Use:   "login",
		Short: "Authenticate with the optional SaaS control plane",
		RunE: func(cmd *cobra.Command, _ []string) error {
			apiURL = normalizedAPIURL(apiURL)
			ctx, cancel := context.WithTimeout(cmd.Context(), timeout)
			defer cancel()
			start, err := startDeviceFlow(ctx, apiURL)
			if err != nil {
				return err
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Open this URL and enter this code:")
			if start.VerificationURIComplete != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "%s\n", start.VerificationURIComplete)
			} else {
				fmt.Fprintf(cmd.OutOrStdout(), "%s\n", start.VerificationURI)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Code: %s\n", start.UserCode)
			fmt.Fprintln(cmd.OutOrStdout(), "Waiting for approval...")
			poll, err := pollDeviceFlow(ctx, apiURL, start)
			if err != nil {
				return err
			}
			store, err := cliauth.NewDefaultFileTokenStore()
			if err != nil {
				return err
			}
			session := cliauth.Session{
				Token:       poll.AccessToken,
				APIURL:      apiURL,
				TokenPrefix: tokenPrefix(poll.AccessToken),
			}
			if err := store.SaveSession(session); err != nil {
				return err
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Login complete. Token stored in the local DevDoctor auth store.")
			return nil
		},
	}
	cmd.Flags().StringVar(&apiURL, "api-url", "", "DevDoctor API URL")
	cmd.Flags().DurationVar(&timeout, "timeout", 2*time.Minute, "maximum time to wait for approval")
	return cmd
}

func newLogoutCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "logout",
		Short: "Clear the local DevDoctor CLI session",
		RunE: func(cmd *cobra.Command, _ []string) error {
			store, err := cliauth.NewDefaultFileTokenStore()
			if err != nil {
				return err
			}
			session, loadErr := store.LoadSession()
			if loadErr == nil && session.Token != "" {
				_ = postLogout(cmd.Context(), normalizedAPIURL(session.APIURL), session.Token)
			}
			if err := store.Clear(); err != nil {
				return err
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Logged out. Local DevDoctor CLI session cleared.")
			return nil
		},
	}
}

func newAuthCommand() *cobra.Command {
	cmd := &cobra.Command{
		Use:   "auth",
		Short: "Inspect or clear optional SaaS authentication",
	}
	cmd.AddCommand(newAuthStatusCommand(), newLogoutCommand())
	return cmd
}

func newWhoamiCommand() *cobra.Command {
	cmd := newAuthStatusCommand()
	cmd.Use = "whoami"
	cmd.Short = "Show the current DevDoctor auth context"
	return cmd
}

func newAuthStatusCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "status",
		Short: "Show the current DevDoctor auth context",
		RunE: func(cmd *cobra.Command, _ []string) error {
			projectToken := os.Getenv("DEVDOCTOR_PROJECT_TOKEN")
			if projectToken != "" {
				fmt.Fprintln(cmd.OutOrStdout(), "Token source: project token env var")
				fmt.Fprintln(cmd.OutOrStdout(), "Logged in: no")
				return nil
			}
			store, err := cliauth.NewDefaultFileTokenStore()
			if err != nil {
				return err
			}
			session, err := store.LoadSession()
			if errors.Is(err, os.ErrNotExist) || session.Token == "" {
				fmt.Fprintln(cmd.OutOrStdout(), "Token source: none")
				fmt.Fprintln(cmd.OutOrStdout(), "Logged in: no")
				return nil
			}
			if err != nil {
				return err
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Token source: user login")
			fmt.Fprintf(cmd.OutOrStdout(), "API: %s\n", normalizedAPIURL(session.APIURL))
			if session.LinkedOrgID != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Org: %s\n", session.LinkedOrgID)
			}
			if session.LinkedProjectID != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Project: %s\n", session.LinkedProjectID)
			}
			whoami, err := fetchWhoami(cmd.Context(), normalizedAPIURL(session.APIURL), session.Token)
			if err == nil {
				if whoami.User != nil {
					fmt.Fprintf(cmd.OutOrStdout(), "User: %s\n", whoami.User.Email)
				}
				fmt.Fprintf(cmd.OutOrStdout(), "Actor: %s\n", whoami.Actor.ActorType)
				for _, membership := range whoami.Actor.Memberships {
					fmt.Fprintf(cmd.OutOrStdout(), "Membership: %s (%s)\n", membership.OrgID, membership.Role)
				}
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Logged in: yes")
			return nil
		},
	}
}

func startDeviceFlow(ctx context.Context, apiURL string) (deviceStartResponse, error) {
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, apiURL+"/v1/auth/device/start", nil)
	if err != nil {
		return deviceStartResponse{}, err
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return deviceStartResponse{}, err
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return deviceStartResponse{}, fmt.Errorf("login start failed with HTTP %d", response.StatusCode)
	}
	var out deviceStartResponse
	if err := json.NewDecoder(response.Body).Decode(&out); err != nil {
		return deviceStartResponse{}, err
	}
	return out, nil
}

func pollDeviceFlow(ctx context.Context, apiURL string, start deviceStartResponse) (devicePollResponse, error) {
	interval := time.Duration(start.Interval) * time.Second
	if interval <= 0 {
		interval = 2 * time.Second
	}
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return devicePollResponse{}, fmt.Errorf("login approval timed out")
		case <-ticker.C:
			poll, pending, err := pollOnce(ctx, apiURL, start.DeviceCode)
			if err != nil {
				return devicePollResponse{}, err
			}
			if pending {
				continue
			}
			if poll.AccessToken == "" {
				return devicePollResponse{}, fmt.Errorf("login approval did not return a token")
			}
			return poll, nil
		}
	}
}

func pollOnce(ctx context.Context, apiURL string, deviceCode string) (devicePollResponse, bool, error) {
	body, err := json.Marshal(map[string]string{"device_code": deviceCode})
	if err != nil {
		return devicePollResponse{}, false, err
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, apiURL+"/v1/auth/device/poll", bytes.NewReader(body))
	if err != nil {
		return devicePollResponse{}, false, err
	}
	request.Header.Set("content-type", "application/json")
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return devicePollResponse{}, false, err
	}
	defer response.Body.Close()
	if response.StatusCode == http.StatusTooManyRequests {
		return devicePollResponse{}, true, nil
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return devicePollResponse{}, false, fmt.Errorf("login poll failed with HTTP %d", response.StatusCode)
	}
	var out devicePollResponse
	if err := json.NewDecoder(response.Body).Decode(&out); err != nil {
		return devicePollResponse{}, false, err
	}
	return out, out.Status == "pending", nil
}

func postLogout(ctx context.Context, apiURL string, token string) error {
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, apiURL+"/v1/auth/logout", nil)
	if err != nil {
		return err
	}
	request.Header.Set("authorization", "Bearer "+token)
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	return nil
}

func fetchWhoami(ctx context.Context, apiURL string, token string) (whoamiResponse, error) {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, apiURL+"/v1/auth/whoami", nil)
	if err != nil {
		return whoamiResponse{}, err
	}
	request.Header.Set("authorization", "Bearer "+token)
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return whoamiResponse{}, err
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return whoamiResponse{}, fmt.Errorf("whoami failed with HTTP %d", response.StatusCode)
	}
	var out whoamiResponse
	if err := json.NewDecoder(response.Body).Decode(&out); err != nil {
		return whoamiResponse{}, err
	}
	return out, nil
}

func normalizedAPIURL(value string) string {
	if strings.TrimSpace(value) == "" {
		value = os.Getenv("DEVDOCTOR_API_URL")
	}
	if strings.TrimSpace(value) == "" {
		value = "http://localhost:4000"
	}
	return strings.TrimRight(strings.TrimSpace(value), "/")
}

func tokenPrefix(token string) string {
	if len(token) <= 12 {
		return token
	}
	return token[:12]
}
