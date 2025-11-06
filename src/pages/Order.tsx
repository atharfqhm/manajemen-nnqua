import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

const orderSchema = z.object({
  name: z.string().trim().min(1, "Nama harus diisi").max(100, "Nama terlalu panjang"),
  phone: z.string().trim().min(10, "Nomor telepon minimal 10 digit").max(15, "Nomor telepon terlalu panjang"),
  address: z.string().trim().min(10, "Alamat harus diisi dengan lengkap").max(500, "Alamat terlalu panjang"),
  quantity: z.number().min(1, "Jumlah minimal 1"),
  notes: z.string().max(500, "Catatan terlalu panjang").optional(),
});

export default function Order() {
  const location = useLocation();
  const navigate = useNavigate();
  const { productId, productName, price } = location.state || {};
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    quantity: 1,
    paymentMethod: "cod" as "cod" | "transfer" | "e_wallet",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  if (!productId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <p>Produk tidak ditemukan</p>
            <Button onClick={() => navigate('/')} className="mt-4">
              Kembali ke Beranda
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPrice = price * formData.quantity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate form data
      orderSchema.parse(formData);

      // Create customer
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .insert({
          name: formData.name,
          phone: formData.phone,
          address: formData.address,
        })
        .select()
        .single();

      if (customerError) throw customerError;

      // Create order
      const { error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_id: customerData.id,
          product_id: productId,
          quantity: formData.quantity,
          total_amount: totalPrice,
          payment_method: formData.paymentMethod,
          delivery_address: formData.address,
          notes: formData.notes,
        });

      if (orderError) throw orderError;

      toast.success('Pesanan berhasil dibuat!', {
        description: 'Terima kasih atas pesanan Anda. Kami akan segera memprosesnya.'
      });
      
      navigate('/');
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error('Validasi gagal', {
          description: error.errors[0].message
        });
      } else {
        toast.error('Gagal membuat pesanan', {
          description: 'Silakan coba lagi'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="mb-6"
        >
          ← Kembali
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Form Pemesanan</CardTitle>
            <p className="text-muted-foreground">
              {productName} - Rp {price.toLocaleString('id-ID')}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="name">Nama Lengkap</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  maxLength={100}
                />
              </div>

              <div>
                <Label htmlFor="phone">Nomor Telepon</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  maxLength={15}
                />
              </div>

              <div>
                <Label htmlFor="address">Alamat Lengkap</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                  maxLength={500}
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="quantity">Jumlah</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>

              <div>
                <Label>Metode Pembayaran</Label>
                <RadioGroup
                  value={formData.paymentMethod}
                  onValueChange={(value) => setFormData({ ...formData, paymentMethod: value as any })}
                  className="mt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="cod" id="cod" />
                    <Label htmlFor="cod" className="cursor-pointer">Cash on Delivery (COD)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="transfer" id="transfer" />
                    <Label htmlFor="transfer" className="cursor-pointer">Transfer Bank</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="e_wallet" id="e_wallet" />
                    <Label htmlFor="e_wallet" className="cursor-pointer">E-Wallet (GoPay, OVO, Dana)</Label>
                  </div>
                </RadioGroup>
              </div>

              <div>
                <Label htmlFor="notes">Catatan (Opsional)</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  maxLength={500}
                  rows={2}
                />
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total:</span>
                  <span className="text-primary">Rp {totalPrice.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? 'Memproses...' : 'Pesan Sekarang'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
