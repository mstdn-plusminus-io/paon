package api

import (
	"testing"

	"github.com/mstdn-plusminus-io/paon/internal/paon/models"
)

func TestSeveranceTypeLabelUsesRailsEventTypeKeys(t *testing.T) {
	for _, tc := range []struct {
		kind int
		want string
	}{
		{kind: 0, want: "管理者によるサーバーの停止 (remote.example)"},
		{kind: 1, want: "ユーザーによるドメインブロック (remote.example)"},
		{kind: 2, want: "アカウントの停止 (remote.example)"},
	} {
		event := models.RelationshipSeveranceEvent{Type: tc.kind, TargetName: "remote.example"}
		if got := severanceTypeLabel(event, "ja"); got != tc.want {
			t.Fatalf("severanceTypeLabel(type=%d) = %q, want %q", tc.kind, got, tc.want)
		}
	}
}

func TestSeveredRelationshipsCountHTMLMatchesRailsView(t *testing.T) {
	if got := severedRelationshipsCountHTML("ja", 0, "/severed_relationships/1/following.csv"); got != "なし" {
		t.Fatalf("zero count = %q, want なし", got)
	}
	want := `<a class="table-action-link" href="/severed_relationships/1/following.csv"><i class="fa fa-download fa-fw"></i> 取り出す (3件)</a>`
	if got := severedRelationshipsCountHTML("ja", 3, "/severed_relationships/1/following.csv"); got != want {
		t.Fatalf("download link = %q, want %q", got, want)
	}
}
