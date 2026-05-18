package commands

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"

	cliauth "github.com/devdoctor/devdoctor/cli/internal/auth"
	"github.com/spf13/cobra"
)

type orgsListResponse struct {
	Organizations []struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Slug string `json:"slug"`
	} `json:"organizations"`
}

type projectsListResponse struct {
	Projects []struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Slug string `json:"slug"`
	} `json:"projects"`
}

func newOrgsCommand() *cobra.Command {
	cmd := &cobra.Command{
		Use:   "orgs",
		Short: "List organizations available to the logged-in CLI user",
	}
	cmd.AddCommand(&cobra.Command{
		Use:   "list",
		Short: "List organizations",
		RunE: func(cmd *cobra.Command, _ []string) error {
			session, err := requireLocalSession()
			if err != nil {
				return err
			}
			var response orgsListResponse
			if err := getJSON(cmd.Context(), normalizedAPIURL(session.APIURL), session.Token, "/v1/orgs", &response); err != nil {
				return err
			}
			for _, org := range response.Organizations {
				fmt.Fprintf(cmd.OutOrStdout(), "%s\t%s\t%s\n", org.ID, org.Slug, org.Name)
			}
			return nil
		},
	})
	return cmd
}

func newProjectsCommand() *cobra.Command {
	var orgID string
	cmd := &cobra.Command{
		Use:   "projects",
		Short: "List projects available to the logged-in CLI user",
	}
	list := &cobra.Command{
		Use:   "list",
		Short: "List projects",
		RunE: func(cmd *cobra.Command, _ []string) error {
			session, err := requireLocalSession()
			if err != nil {
				return err
			}
			selectedOrg := firstNonEmptyLocal(orgID, session.LinkedOrgID)
			if selectedOrg == "" {
				return fmt.Errorf("missing org; pass --org or run devdoctor project link")
			}
			var response projectsListResponse
			path := "/v1/orgs/" + selectedOrg + "/projects"
			if err := getJSON(cmd.Context(), normalizedAPIURL(session.APIURL), session.Token, path, &response); err != nil {
				return err
			}
			for _, project := range response.Projects {
				fmt.Fprintf(cmd.OutOrStdout(), "%s\t%s\t%s\n", project.ID, project.Slug, project.Name)
			}
			return nil
		},
	}
	list.Flags().StringVar(&orgID, "org", "", "organization id")
	cmd.AddCommand(list)
	return cmd
}

func newProjectCommand() *cobra.Command {
	cmd := &cobra.Command{
		Use:   "project",
		Short: "Manage the local CLI project link",
	}
	var orgID string
	var projectID string
	link := &cobra.Command{
		Use:   "link",
		Short: "Link the CLI auth store to an org/project",
		RunE: func(cmd *cobra.Command, _ []string) error {
			if orgID == "" || projectID == "" {
				return fmt.Errorf("both --org and --project are required")
			}
			store, err := cliauth.NewDefaultFileTokenStore()
			if err != nil {
				return err
			}
			session, err := store.LoadSession()
			if err != nil {
				return err
			}
			session.LinkedOrgID = orgID
			session.LinkedProjectID = projectID
			if err := store.SaveSession(session); err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Linked org %s and project %s in the local auth store.\n", orgID, projectID)
			return nil
		},
	}
	link.Flags().StringVar(&orgID, "org", "", "organization id")
	link.Flags().StringVar(&projectID, "project", "", "project id")
	cmd.AddCommand(link)
	return cmd
}

func requireLocalSession() (cliauth.Session, error) {
	store, err := cliauth.NewDefaultFileTokenStore()
	if err != nil {
		return cliauth.Session{}, err
	}
	session, err := store.LoadSession()
	if err != nil {
		return cliauth.Session{}, err
	}
	if session.Token == "" {
		return cliauth.Session{}, fmt.Errorf("not logged in; run devdoctor login")
	}
	return session, nil
}

func getJSON(ctx context.Context, apiURL string, token string, path string, out any) error {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, apiURL+path, nil)
	if err != nil {
		return err
	}
	request.Header.Set("authorization", "Bearer "+token)
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return fmt.Errorf("api returned HTTP %d", response.StatusCode)
	}
	return json.NewDecoder(response.Body).Decode(out)
}

func firstNonEmptyLocal(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}
