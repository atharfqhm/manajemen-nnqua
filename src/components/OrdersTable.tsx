import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Order {
  id: string;
  customer_id: string;
  product_id: string;
  quantity: number;
  total_amount: number;
  payment_method: string;
  status: string;
  delivery_address: string;
  notes?: string;
  created_at: string;
  customers: { name: string; phone: string };
  products: { name: string };
}

interface OrdersTableProps {
  onUpdate: () => void;
}

export function OrdersTable({ onUpdate }: OrdersTableProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadOrders();
    
    // Subscribe to realtime changes
    const channel = supabase
      .channel('orders-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders'
        },
        () => {
          loadOrders();
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadOrders = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        customers (name, phone),
        products (name)
      `)
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setOrders(data as any);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: 'baru' | 'dikirim' | 'selesai') => {
    setLoading(true);
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      toast.error('Gagal update status');
    } else {
      toast.success('Status berhasil diupdate');
      loadOrders();
      onUpdate();
    }
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      baru: "default",
      dikirim: "secondary",
      selesai: "outline",
    };
    return <Badge variant={variants[status] || "default"}>{status.toUpperCase()}</Badge>;
  };

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cod: "COD",
      transfer: "Transfer",
      e_wallet: "E-Wallet",
    };
    return labels[method] || method;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manajemen Pesanan</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Tanggal</th>
                <th className="text-left p-2">Pelanggan</th>
                <th className="text-left p-2">Produk</th>
                <th className="text-left p-2">Jumlah</th>
                <th className="text-left p-2">Total</th>
                <th className="text-left p-2">Pembayaran</th>
                <th className="text-left p-2">Status</th>
                <th className="text-left p-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b">
                  <td className="p-2">{new Date(order.created_at).toLocaleDateString('id-ID')}</td>
                  <td className="p-2">
                    <div>{order.customers?.name}</div>
                    <div className="text-sm text-muted-foreground">{order.customers?.phone}</div>
                  </td>
                  <td className="p-2">{order.products?.name}</td>
                  <td className="p-2">{order.quantity}</td>
                  <td className="p-2">Rp {Number(order.total_amount).toLocaleString('id-ID')}</td>
                  <td className="p-2">{getPaymentMethodLabel(order.payment_method)}</td>
                  <td className="p-2">{getStatusBadge(order.status)}</td>
                  <td className="p-2">
                    <Select
                      value={order.status}
                      onValueChange={(value) => updateOrderStatus(order.id, value as 'baru' | 'dikirim' | 'selesai')}
                      disabled={loading}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="baru">Baru</SelectItem>
                        <SelectItem value="dikirim">Dikirim</SelectItem>
                        <SelectItem value="selesai">Selesai</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
