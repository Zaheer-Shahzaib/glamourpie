import { useState, createContext, useContext, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../Services/api";
import { MarketplaceInfo } from "../Services/spapi-services";

const ACTIVE_SELLER_ID_KEY = "activeSellerId";

type MarketplaceContextType = {
  marketplaces: MarketplaceInfo[];
  activeSellerId: number | null;
  activeMarketplace: MarketplaceInfo | null;
  loading: boolean;
  error: string | null;
  switchMarketplace: (sellerId: number) => void;
  refreshMarketplaces: (options?: { silent?: boolean }) => Promise<void>;
};

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();
  const [marketplaces, setMarketplaces] = useState<MarketplaceInfo[]>([]);
  const [activeSellerId, setActiveSellerId] = useState<number | null>(() => {
    const stored = localStorage.getItem(ACTIVE_SELLER_ID_KEY);
    return stored ? Number(stored) : null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeMarketplace =
    marketplaces.find((m) => m.id === activeSellerId) || null;

  const refreshMarketplaces = useCallback(async (options: { silent?: boolean } = {}) => {
    const silent = options.silent === true;
    try {
      if (!silent) setLoading(true);
      setError(null);
      const response = await api.get("/api/aws/seller-status");
      const data = response.data;

      if (data.success && data.marketplaces) {
        setMarketplaces(data.marketplaces);
        const enabledMarketplaces = data.marketplaces.filter(
          (m: MarketplaceInfo) => m.enabled !== false && m.isAuthorized === true
        );

        // If no activeSellerId is set yet, use the default marketplace
        const activeStillValid = enabledMarketplaces.some(
          (m: MarketplaceInfo) => m.id === activeSellerId
        );
        if (!activeStillValid) {
          const defaultMp = enabledMarketplaces.find((m: MarketplaceInfo) => m.isDefault);
          if (defaultMp) {
            setActiveSellerId(defaultMp.id);
            localStorage.setItem(ACTIVE_SELLER_ID_KEY, String(defaultMp.id));
          } else if (enabledMarketplaces.length > 0) {
            setActiveSellerId(enabledMarketplaces[0].id);
            localStorage.setItem(ACTIVE_SELLER_ID_KEY, String(enabledMarketplaces[0].id));
          } else {
            setActiveSellerId(null);
            localStorage.removeItem(ACTIVE_SELLER_ID_KEY);
          }
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch marketplaces:", err);
      setError(err?.response?.data?.message || "Failed to load marketplaces");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [activeSellerId]);

  const switchMarketplace = useCallback(
    (sellerId: number) => {
      const exists = marketplaces.some(
        (m) => m.id === sellerId && m.enabled !== false && m.isAuthorized === true
      );
      if (!exists) {
        setError("Selected marketplace not found in your account.");
        return;
      }
      setActiveSellerId(sellerId);
      localStorage.setItem(ACTIVE_SELLER_ID_KEY, String(sellerId));
      queryClient.invalidateQueries();
      setError(null);
    },
    [marketplaces, queryClient]
  );

  // Fetch marketplaces on mount
  useEffect(() => {
    refreshMarketplaces();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MarketplaceContext.Provider
      value={{
        marketplaces,
        activeSellerId,
        activeMarketplace,
        loading,
        error,
        switchMarketplace,
        refreshMarketplaces,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = () => {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return context;
};
