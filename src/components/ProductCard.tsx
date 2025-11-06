import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  stock: number;
  description?: string;
}

export function ProductCard({ id, name, price, stock, description }: ProductCardProps) {
  const navigate = useNavigate();

  return (
    <Card className="overflow-hidden hover:shadow-[var(--shadow-medium)] transition-shadow">
      <CardContent className="p-6">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <svg
            className="w-8 h-8 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h3 className="text-xl font-bold mb-2">{name}</h3>
        <p className="text-muted-foreground mb-4">{description}</p>
        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-3xl font-bold text-primary">
            Rp {price.toLocaleString('id-ID')}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Stok: {stock > 0 ? `${stock} unit` : 'Habis'}
        </p>
      </CardContent>
      <CardFooter className="p-6 pt-0">
        <Button
          className="w-full"
          onClick={() => navigate('/order', { state: { productId: id, productName: name, price } })}
          disabled={stock === 0}
        >
          {stock > 0 ? 'Pesan Sekarang' : 'Stok Habis'}
        </Button>
      </CardFooter>
    </Card>
  );
}
