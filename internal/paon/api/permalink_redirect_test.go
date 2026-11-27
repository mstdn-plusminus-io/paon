package api

import (
	"database/sql"
	"reflect"
	"testing"

	"github.com/mstdn-plusminus-io/paon/internal/paon/models"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// permalinkRemoteRecordsDB is a dry-run database that answers every account
// and status lookup with a public status by a remote account.
func permalinkRemoteRecordsDB(t *testing.T) *gorm.DB {
	t.Helper()
	database, err := gorm.Open(postgres.New(postgres.Config{
		DSN: "host=127.0.0.1 port=1 user=paon dbname=paon sslmode=disable",
	}), &gorm.Config{DryRun: true, DisableAutomaticPing: true, SkipDefaultTransaction: true})
	if err != nil {
		t.Fatal(err)
	}
	remoteAccount := func() models.Account {
		return models.Account{
			ID:       7,
			Username: "alice",
			Domain:   sql.NullString{String: "remote.example", Valid: true},
			URL:      sql.NullString{String: "https://remote.example/@alice", Valid: true},
		}
	}
	if err := database.Callback().Query().After("gorm:query").Before("gorm:preload").Register("paon_test:remote_permalink", func(db *gorm.DB) {
		switch dest := db.Statement.Dest.(type) {
		case *models.Account:
			*dest = remoteAccount()
		case *[]*models.Account:
			account := remoteAccount()
			*dest = append(*dest, &account)
		case *models.Status:
			*dest = models.Status{
				ID:         123,
				AccountID:  7,
				Visibility: 0,
				URL:        sql.NullString{String: "https://remote.example/@alice/123", Valid: true},
			}
		}
	}); err != nil {
		t.Fatal(err)
	}
	return database
}

func TestPermalinkRedirectPathSegmentsMatchRailsDeckStripping(t *testing.T) {
	for _, tc := range []struct {
		path string
		want []string
	}{
		{path: "/@alice@remote.example/123", want: []string{"@alice@remote.example", "123"}},
		{path: "/statuses/123", want: []string{"statuses", "123"}},
		{path: "/deck/statuses/123", want: []string{"statuses", "123"}},
		{path: "/deck/@alice@remote.example", want: []string{"@alice@remote.example"}},
		{path: "/deck", want: nil},
	} {
		if got := permalinkPathSegments(tc.path); !reflect.DeepEqual(got, tc.want) {
			t.Fatalf("permalinkPathSegments(%q) = %#v, want %#v", tc.path, got, tc.want)
		}
	}

	s := &Server{}
	if got := s.permalinkRedirectPath("/deck/getting-started"); got != "/getting-started" {
		t.Fatalf("deck redirect = %q, want /getting-started", got)
	}
	if got := s.permalinkRedirectPath("/deck"); got != "" {
		t.Fatalf("empty deck redirect = %q, want empty", got)
	}
}

func TestPermalinkRedirectGuardsMatchRailsSignedAndRemoteURLBoundaries(t *testing.T) {
	s := &Server{}
	user := &models.User{ID: 10}
	account := &models.Account{ID: 20}
	if got := s.webAppPermalinkRedirectPath("/deck/getting-started", account, user); got != "" {
		t.Fatalf("signed non-moved user redirect = %q, want empty", got)
	}
	account.MovedToAccountID = sql.NullInt64{Int64: 99, Valid: true}
	if got := s.webAppPermalinkRedirectPath("/deck/getting-started", account, user); got != "" {
		t.Fatalf("nil DB moved user redirect = %q, want empty", got)
	}

	s.db = permalinkRemoteRecordsDB(t)
	for _, tc := range []struct {
		path string
		want string
	}{
		{path: "/@alice@remote.example/123", want: "https://remote.example/@alice/123"},
		{path: "/statuses/123", want: "https://remote.example/@alice/123"},
		{path: "/deck/statuses/123", want: "https://remote.example/@alice/123"},
		{path: "/@alice@remote.example", want: "https://remote.example/@alice"},
		{path: "/accounts/7", want: "https://remote.example/@alice"},
		{path: "/deck/getting-started", want: "/getting-started"},
	} {
		if got := s.webAppPermalinkRedirectPath(tc.path, nil, nil); got != tc.want {
			t.Fatalf("signed-out redirect for %s = %q, want %q", tc.path, got, tc.want)
		}
		if got := s.webAppPermalinkRedirectPath(tc.path, account, user); got != tc.want {
			t.Fatalf("moved user redirect for %s = %q, want %q", tc.path, got, tc.want)
		}
	}

	if got := permalinkRemoteURL(sql.NullString{String: "https://remote.example/@alice", Valid: true}); got != "https://remote.example/@alice" {
		t.Fatalf("remote URL = %q", got)
	}
	for _, value := range []sql.NullString{
		{},
		{String: " https://remote.example/@alice", Valid: true},
		{String: "ftp://remote.example/@alice", Valid: true},
		{String: "", Valid: true},
	} {
		if got := permalinkRemoteURL(value); got != "" {
			t.Fatalf("permalinkRemoteURL(%#v) = %q, want empty", value, got)
		}
	}
}
