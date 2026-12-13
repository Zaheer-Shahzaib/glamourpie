import { useState, useEffect } from "react";
import {
  Container,
  Paper,
  Title,
  Text,
  Stack,
  Group,
  Switch,
  Divider,
  Badge,
  Loader,
  Card,
  Button,
} from "@mantine/core";
import { useLocation } from "react-router-dom";
import { useMarketplace } from "../../Context/useMarketplace";
import { useAuth } from "../../Context/useAuth";
import { toggleMarketplace, getAmazonAuthUrl } from "../../Services/spapi-services";
import { notifications } from "@mantine/notifications";
import { IconExternalLink } from "@tabler/icons-react";

const FLAG_EMOJI: Record<string, string> = {
  "amazon.ae": "🇦🇪",
  "amazon.sa": "🇸🇦",
};

const getFlag = (marketplace: string): string => {
  return FLAG_EMOJI[marketplace] || "🏪";
};

// Static KSA marketplace definition for display when not yet authorized
const KSA_MARKETPLACE = {
  domain: "amazon.sa",
  name: "Saudi Arabia",
  region: "EU" as const,
  currency: "SAR",
  flag: "🇸🇦",
};

export default function SettingsMarketplacePage() {
  const { marketplaces, loading, refreshMarketplaces } = useMarketplace();
  const { token } = useAuth();
  const location = useLocation();
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [authorizing, setAuthorizing] = useState(false);

  // Check if KSA marketplace is already authorized (exists in marketplaces list)
  const ksaMarketplace = marketplaces.find(
    (mp) => mp.marketplace === "amazon.sa" && mp.isAuthorized === true
  );
  const authorizedMarketplaces = marketplaces.filter(
    (mp) => mp.isAuthorized === true
  );

  // Refresh marketplace list on every visit to this page so that a
  // just-completed OAuth flow is reflected immediately. Keep this refresh
  // silent so ProtectedRoute does not unmount/remount the page while it runs.
  useEffect(() => {
    refreshMarketplaces({ silent: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle OAuth error callback redirected to this page
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("amazon_auth") === "error") {
      const errorMsg = params.get("error") || "unknown_error";
      const messages: Record<string, string> = {
        missing_params: "Authorization failed: missing parameters from Amazon.",
        invalid_state: "Authorization failed: invalid state. Please try again.",
        amazon_account_mismatch:
          "This Amazon Seller account is already connected to another RunAnalytic account.",
      };
      notifications.show({
        title: "Authorization Failed",
        message: messages[errorMsg] || `Authorization failed (${errorMsg}). Please try again.`,
        color: "red",
      });
    }
  }, [location.search]);

  const handleToggle = async (sellerId: number, enabled: boolean) => {
    try {
      setSaving((prev) => ({ ...prev, [sellerId]: true }));
      await toggleMarketplace(sellerId, enabled);
      await refreshMarketplaces({ silent: true });
      notifications.show({
        title: "Success",
        message: `Marketplace ${enabled ? "enabled" : "disabled"}.`,
        color: "green",
      });
    } catch (err: any) {
      notifications.show({
        title: "Error",
        message: err?.response?.data?.message || "Failed to toggle marketplace",
        color: "red",
      });
    } finally {
      setSaving((prev) => ({ ...prev, [sellerId]: false }));
    }
  };

  const handleAuthorizeKSA = async () => {
    try {
      setAuthorizing(true);
      const authToken = token || "";
      const response = await getAmazonAuthUrl(authToken, {
        marketplace: KSA_MARKETPLACE.domain,
        currency: KSA_MARKETPLACE.currency,
        region: KSA_MARKETPLACE.region,
        source: "marketplace-settings",
      });
      if (response.success && response.url) {
        window.location.href = response.url;
      } else {
        notifications.show({
          title: "Error",
          message: "Failed to generate Amazon authorization link.",
          color: "red",
        });
      }
    } catch (err: any) {
      notifications.show({
        title: "Error",
        message:
          err?.response?.data?.message || "Failed to start authorization.",
        color: "red",
      });
    } finally {
      setAuthorizing(false);
    }
  };

  if (loading) {
    return (
      <Container size="lg" py="xl">
        <Loader />
      </Container>
    );
  }

  return (
    <Container size="lg" py="xl">
      <Paper p="xl" radius="md" withBorder>
        <Stack gap="lg">
          <div>
            <Title order={3}>Marketplace Settings</Title>
            <Text size="sm" c="dimmed">
              Enable or disable connected Amazon marketplaces. Invoice automation
              and VAT preferences are managed in Invoice Settings.
            </Text>
          </div>

          <Divider />

          <>
              {authorizedMarketplaces.length === 0 && (
                <Text c="dimmed">
                  No authorized marketplaces yet. Authorize KSA below or connect your Amazon Seller account.
                </Text>
              )}
              {authorizedMarketplaces.map((mp) => (
                <Card key={mp.id} withBorder padding="md" radius="sm">
                  <Stack gap="sm">
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm">
                        <Text size="xl">{getFlag(mp.marketplace)}</Text>
                        <div>
                          <Text fw={600}>{mp.marketplaceName || mp.marketplace}</Text>
                          <Text size="xs" c="dimmed">
                            {mp.marketplace} · {mp.currency}
                            {mp.isDefault && (
                              <Badge size="xs" ml="xs" color="blue" variant="light">
                                Default
                              </Badge>
                            )}
                          </Text>
                        </div>
                      </Group>
                      <Switch
                        checked={mp.enabled !== false}
                        onChange={(e) => handleToggle(mp.id, e.currentTarget.checked)}
                        disabled={saving[mp.id]}
                        label={mp.enabled !== false ? "Enabled" : "Disabled"}
                        color="green"
                      />
                    </Group>

                    <Divider />
                    <Text size="sm" c="dimmed">
                      Statutory VAT rate: {mp.marketplace === "amazon.sa" ? 15 : 5}%
                      {" · "}VAT inclusion and invoice automation are controlled from Invoice Settings.
                    </Text>
                  </Stack>
                </Card>
              ))}

              {/* KSA marketplace card — shown when not yet authorized */}
              {!ksaMarketplace && (
                <Card withBorder padding="md" radius="sm">
                  <Stack gap="sm">
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm">
                        <Text size="xl">{KSA_MARKETPLACE.flag}</Text>
                        <div>
                          <Text fw={600}>{KSA_MARKETPLACE.name}</Text>
                          <Text size="xs" c="dimmed">
                            {KSA_MARKETPLACE.domain} · {KSA_MARKETPLACE.currency}
                          </Text>
                        </div>
                      </Group>
                      <Button
                        onClick={handleAuthorizeKSA}
                        loading={authorizing}
                        rightSection={<IconExternalLink size={16} />}
                        color="blue"
                      >
                        Authorize
                      </Button>
                    </Group>

                    <Divider />
                    <Text size="sm" c="dimmed">
                      Statutory VAT rate: 15%
                      {" · "}Authorize your KSA seller account to enable invoice generation.
                    </Text>
                  </Stack>
                </Card>
              )}
          </>
        </Stack>
      </Paper>
    </Container>
  );
}
