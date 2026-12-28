import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

/** First, last and the pages around the current one; `null` marks a gap. */
function visiblePages(page: number, pageCount: number) {
  const pages: (number | null)[] = [];
  for (let n = 1; n <= pageCount; n++) {
    if (n === 1 || n === pageCount || Math.abs(n - page) <= 1) pages.push(n);
    else if (pages[pages.length - 1] !== null) pages.push(null);
  }
  return pages;
}

export default function Pagination({ page, pageCount, onPageChange }: Props) {
  if (pageCount <= 1) return null;
  return (
    <nav
      aria-label="Phân trang"
      className="flex items-center justify-center gap-1 border-t px-2 py-3 md:justify-end md:px-6"
    >
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Trang trước"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft />
      </Button>
      {visiblePages(page, pageCount).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-muted-foreground" aria-hidden="true">
            …
          </span>
        ) : (
          <Button
            key={n}
            variant={n === page ? 'default' : 'ghost'}
            size="icon-lg"
            aria-label={`Trang ${n}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onPageChange(n)}
          >
            {n}
          </Button>
        ),
      )}
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Trang sau"
        disabled={page === pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}
