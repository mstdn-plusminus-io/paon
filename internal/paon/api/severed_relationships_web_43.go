package api

import (
	"encoding/csv"
	"html"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v5"
	"github.com/mstdn-plusminus-io/paon/internal/paon/models"
)

func (s *Server) severedRelationshipsPage(c *echo.Context) error {
	account, _, user, err := s.requireFunctionalAccountForWeb(c)
	if err != nil {
		return webAuthResponseError(err)
	}
	var events []models.AccountRelationshipSeveranceEvent
	if err := s.db.Preload("RelationshipSeveranceEvent").Where("account_id = ?", account.ID).Order("id DESC").Find(&events).Error; err != nil {
		return err
	}
	locale := s.webLocale(c, user)
	var body strings.Builder
	body.WriteString(`<p class="muted-hint">` + html.EscapeString(settingsT(locale, "severed_relationships.preamble", "You may lose follows and followers when you block a domain or when your moderators decide to suspend a remote server. When that happens, you will be able to download lists of severed relationships, to be inspected and possibly imported on another server.")) + `</p>`)
	if len(events) > 0 {
		body.WriteString(`<div class="table-wrapper"><table class="table"><thead><tr><th>` + html.EscapeString(settingsT(locale, "exports.archive_takeout.date", "Date")) + `</th><th>` + html.EscapeString(settingsT(locale, "severed_relationships.type", "Event")) + `</th><th>` + html.EscapeString(settingsT(locale, "severed_relationships.lost_follows", "Lost follows")) + `</th><th>` + html.EscapeString(settingsT(locale, "severed_relationships.lost_followers", "Lost followers")) + `</th></tr></thead><tbody>`)
		for _, event := range events {
			id := strconv.FormatInt(event.ID, 10)
			created := formatRailsLocalizedTime(locale, event.CreatedAt)
			body.WriteString(`<tr><td><time class="formatted" datetime="` + html.EscapeString(event.CreatedAt.UTC().Format(time.RFC3339)) + `" title="` + html.EscapeString(created) + `">` + html.EscapeString(created) + `</time></td><td>` + html.EscapeString(severanceTypeLabel(event.RelationshipSeveranceEvent, locale)) + `</td>`)
			if event.RelationshipSeveranceEvent.Purged {
				body.WriteString(`<td rowspan="2">` + html.EscapeString(settingsT(locale, "severed_relationships.purged", "Information about this server has been purged by your server's administrators.")) + `</td>`)
			} else {
				body.WriteString(`<td>` + severedRelationshipsCountHTML(locale, event.FollowingCount, "/severed_relationships/"+id+"/following.csv") + `</td><td>` + severedRelationshipsCountHTML(locale, event.FollowersCount, "/severed_relationships/"+id+"/followers.csv") + `</td>`)
			}
			body.WriteString(`</tr>`)
		}
		body.WriteString(`</tbody></table></div>`)
	}
	return c.HTML(http.StatusOK, authPageHTML(settingsT(locale, "settings.severed_relationships", "Severed relationships"), "", "", body.String(), locale))
}

// severanceTypeLabel follows RelationshipSeveranceEvent's type enum
// (domain_block: 0, user_domain_block: 1, account_suspension: 2).
func severanceTypeLabel(event models.RelationshipSeveranceEvent, locale string) string {
	vars := map[string]string{"target_name": event.TargetName}
	switch event.Type {
	case 0:
		return settingsTVars(locale, "severed_relationships.event_type.domain_block", "Server suspension (%{target_name})", vars)
	case 1:
		return settingsTVars(locale, "severed_relationships.event_type.user_domain_block", "You blocked %{target_name}", vars)
	case 2:
		return settingsTVars(locale, "severed_relationships.event_type.account_suspension", "Account suspension (%{target_name})", vars)
	default:
		return event.TargetName
	}
}

func severedRelationshipsCountHTML(locale string, count int, href string) string {
	if count == 0 {
		return html.EscapeString(settingsT(locale, "generic.none", "None"))
	}
	label := settingsTVars(locale, "severed_relationships.download", "Download (%{count})", map[string]string{"count": strconv.Itoa(count)})
	return adminTableActionLinkHTML("download", label, href, "", "")
}

func (s *Server) severedRelationshipsFollowing(c *echo.Context) error {
	return s.severedRelationshipsCSV(c, 1)
}
func (s *Server) severedRelationshipsFollowers(c *echo.Context) error {
	return s.severedRelationshipsCSV(c, 0)
}

func (s *Server) severedRelationshipsCSV(c *echo.Context, direction int) error {
	account, _, _, err := s.requireFunctionalAccountForWeb(c)
	if err != nil {
		return webAuthResponseError(err)
	}
	var event models.AccountRelationshipSeveranceEvent
	if err := s.db.Preload("RelationshipSeveranceEvent").Where("id = ? AND account_id = ?", c.Param("id"), account.ID).First(&event).Error; err != nil || event.RelationshipSeveranceEvent.Purged {
		return apiError(c, http.StatusNotFound, "Record not found")
	}
	var rows []models.SeveredRelationship
	if err := s.db.Preload("RemoteAccount").Where("relationship_severance_event_id = ? AND local_account_id = ? AND direction = ?", event.RelationshipSeveranceEventID, account.ID, direction).Order("id DESC").Find(&rows).Error; err != nil {
		return err
	}
	var output strings.Builder
	writer := csv.NewWriter(&output)
	if direction == 1 {
		_ = writer.Write([]string{"Account address", "Show boosts", "Notify on new posts", "Languages"})
	} else {
		_ = writer.Write([]string{"Account address"})
	}
	for _, row := range rows {
		if direction == 1 {
			_ = writer.Write([]string{row.RemoteAccount.Acct(), strconv.FormatBool(row.ShowReblogs.Bool), strconv.FormatBool(row.Notify.Bool), strings.Join(row.Languages, ", ")})
		} else {
			_ = writer.Write([]string{row.RemoteAccount.Acct()})
		}
	}
	writer.Flush()
	if err := writer.Error(); err != nil {
		return err
	}
	c.Response().Header().Set("Cache-Control", "private, no-store")
	c.Response().Header().Set("Content-Disposition", `attachment; filename="`+map[int]string{0: "followers", 1: "following"}[direction]+`-`+event.RelationshipSeveranceEvent.TargetName+`.csv"`)
	return c.Blob(http.StatusOK, "text/csv; charset=utf-8", []byte(output.String()))
}
