import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../Context/useAuth";
import { useMarketplace } from "../Context/useMarketplace";
import { fetchOrders, fetchOrderStats } from "../Services/order-services";
import { OrderQueryParams } from "../types/order.types";

/**
 * Fetches a single SP-API page of orders.
 * Pass nextToken for subsequent pages; date window is handled by the backend.
 * Query key includes sellerId for per-marketplace cache separation.
 */
export const useOrders = (params: OrderQueryParams = {}) => {
  const { token } = useAuth();
  const { activeSellerId } = useMarketplace();

  return useQuery({
    queryKey: ["orders", activeSellerId, params],
    queryFn: () => fetchOrders(token!, params),
    enabled: !!token && !!activeSellerId,
    staleTime: 1000 * 60 * 60 * 2, // 2 hours
    placeholderData: (previousData) => previousData,
  });
};

/**
 * Fetches order statistics (totals, revenue, counts).
 * Query key includes sellerId for per-marketplace cache separation.
 */
export const useOrderStats = () => {
  const { token } = useAuth();
  const { activeSellerId } = useMarketplace();

  return useQuery({
    queryKey: ["orderStats", activeSellerId],
    queryFn: () => fetchOrderStats(token!),
    enabled: !!token && !!activeSellerId,
    staleTime: 1000 * 60 * 60 * 2, // 2 hours
  });
};
