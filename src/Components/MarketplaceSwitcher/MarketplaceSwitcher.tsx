import { Select, Group, Text, Loader, Badge } from "@mantine/core";
import { useMarketplace } from "../../Context/useMarketplace";
import { notifications } from "@mantine/notifications";

const FLAG_EMOJI: Record<string, string> = {
  "amazon.ae": "🇦🇪",
  "amazon.sa": "🇸🇦",
  "amazon.eg": "🇪🇬",
  "amazon.com": "🇺🇸",
  "amazon.ca": "🇨🇦",
  "amazon.co.uk": "🇬🇧",
  "amazon.de": "🇩🇪",
  "amazon.fr": "🇫🇷",
  "amazon.it": "🇮🇹",
  "amazon.es": "🇪🇸",
  "amazon.in": "🇮🇳",
  "amazon.nl": "🇳🇱",
  "amazon.se": "🇸🇪",
  "amazon.pl": "🇵🇱",
  "amazon.com.tr": "🇹🇷",
  "amazon.co.jp": "🇯🇵",
  "amazon.com.au": "🇦🇺",
  "amazon.sg": "🇸🇬",
  "amazon.com.mx": "🇲🇽",
  "amazon.com.br": "🇧🇷",
  "amazon.be": "🇧🇪",
};

const getFlag = (marketplace: string): string => {
  return FLAG_EMOJI[marketplace] || "🏪";
};

const MarketplaceSwitcher = () => {
  const {
    marketplaces,
    activeSellerId,
    activeMarketplace,
    loading,
    error,
    switchMarketplace,
  } = useMarketplace();

  if (loading) {
    return <Loader size="sm" />;
  }

  if (error) {
    return (
      <Badge color="red" variant="light" size="sm">
        Error
      </Badge>
    );
  }

  // Only authorized and enabled marketplace records can be selected.
  const enabledMarketplaces = marketplaces.filter(
    (mp) => mp.enabled !== false && mp.isAuthorized === true
  );

  if (enabledMarketplaces.length === 0) {
    return null;
  }

  const options = enabledMarketplaces.map((mp) => ({
    value: String(mp.id),
    label: `${getFlag(mp.marketplace)} ${mp.marketplaceName || mp.marketplace} (${mp.currency})`,
  }));

  const handleChange = (value: string | null) => {
    if (!value) return;
    const sellerId = Number(value);
    try {
      switchMarketplace(sellerId);
    } catch (err) {
      notifications.show({
        title: "Switch Failed",
        message: "Could not switch marketplace. Please try again.",
        color: "red",
      });
    }
  };

  return (
    <Group gap="xs">
      {activeMarketplace && (
        <Text size="xs" c="dimmed" visibleFrom="sm">
          {getFlag(activeMarketplace.marketplace)}
        </Text>
      )}
      <Select
        data={options}
        value={activeSellerId ? String(activeSellerId) : null}
        onChange={handleChange}
        placeholder="Select marketplace"
        size="xs"
        w={200}
        styles={{
          input: {
            fontWeight: 500,
            fontSize: "0.75rem",
          },
        }}
      />
    </Group>
  );
};

export default MarketplaceSwitcher;
