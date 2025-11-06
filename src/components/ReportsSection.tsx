import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import * as XLSX from 'xlsx';

export function ReportsSection() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);

  const generateReport = async (format: 'excel' | 'pdf') => {
    if (!startDate || !endDate) {
      toast.error('Pilih tanggal mulai dan akhir');
      return;
    }

    setLoading(true);
    try {
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select(`
          *,
          orders (
            id,
            quantity,
            payment_method,
            customers (name, phone),
            products (name)
          )
        `)
        .gte('created_at', startDate)
        .lte('created_at', endDate + 'T23:59:59')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!transactions || transactions.length === 0) {
        toast.error('Tidak ada data pada periode tersebut');
        setLoading(false);
        return;
      }

      if (format === 'excel') {
        const reportData = transactions.map(t => ({
          'Tanggal': new Date(t.created_at).toLocaleDateString('id-ID'),
          'Pelanggan': (t.orders as any)?.customers?.name || '-',
          'Telepon': (t.orders as any)?.customers?.phone || '-',
          'Produk': (t.orders as any)?.products?.name || '-',
          'Jumlah': (t.orders as any)?.quantity || 0,
          'Pembayaran': (t.orders as any)?.payment_method || '-',
          'Total': Number(t.amount),
          'Keterangan': t.description || '-',
        }));

        const ws = XLSX.utils.json_to_sheet(reportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Laporan");
        XLSX.writeFile(wb, `laporan-${startDate}-${endDate}.xlsx`);
        toast.success('Laporan Excel berhasil diunduh');
      } else {
        // PDF generation using basic HTML print
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          const total = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
          const html = `
            <html>
              <head>
                <title>Laporan Penjualan</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  h1 { color: #0ea5e9; }
                  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                  th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  th { background-color: #0ea5e9; color: white; }
                  .total { font-weight: bold; margin-top: 20px; font-size: 18px; }
                </style>
              </head>
              <body>
                <h1>Laporan Penjualan & Keuangan</h1>
                <p>Periode: ${new Date(startDate).toLocaleDateString('id-ID')} - ${new Date(endDate).toLocaleDateString('id-ID')}</p>
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Pelanggan</th>
                      <th>Produk</th>
                      <th>Jumlah</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${transactions.map(t => `
                      <tr>
                        <td>${new Date(t.created_at).toLocaleDateString('id-ID')}</td>
                        <td>${(t.orders as any)?.customers?.name || '-'}</td>
                        <td>${(t.orders as any)?.products?.name || '-'}</td>
                        <td>${(t.orders as any)?.quantity || 0}</td>
                        <td>Rp ${Number(t.amount).toLocaleString('id-ID')}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
                <div class="total">
                  Total Pendapatan: Rp ${total.toLocaleString('id-ID')}
                </div>
                <script>window.print();</script>
              </body>
            </html>
          `;
          printWindow.document.write(html);
          printWindow.document.close();
        }
        toast.success('Laporan PDF siap dicetak');
      }
    } catch (error) {
      toast.error('Gagal membuat laporan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Laporan Penjualan & Keuangan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="start-date">Tanggal Mulai</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="end-date">Tanggal Akhir</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-4">
          <Button 
            onClick={() => generateReport('excel')} 
            disabled={loading}
            className="flex-1"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export ke Excel
          </Button>
          <Button 
            onClick={() => generateReport('pdf')} 
            disabled={loading}
            variant="secondary"
            className="flex-1"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Export ke PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
