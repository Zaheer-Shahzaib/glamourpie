import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../Context/useAuth";
import { getPastInvoiceBalance } from "../Services/past-invoice-services";
import { useMarketplace } from "../Context/useMarketplace";

export const pastInvoiceBalanceQueryKey = (token: string | null, sellerId: number | null = null) =>
  ["pastInvoiceBalance", token, sellerId] as const;

export function usePastInvoiceBalance() {
  const { token } = useAuth();
  const { activeSellerId } = useMarketplace();
  return useQuery({
    queryKey: pastInvoiceBalanceQueryKey(token, activeSellerId),
    queryFn: () => getPastInvoiceBalance(token!),
    enabled: !!token && !!activeSellerId,
    staleTime: 1000 * 60 * 10,
  });
}

export function useHasHistoricalAccess(): boolean {
  const { data } = usePastInvoiceBalance();
  if (!data?.success) return false;
  return Boolean(
    data.hasHistoricalAccess ??
      (data.pastInvoiceBalance?.purchasedQuantity ?? 0) > 0,
  );
}
