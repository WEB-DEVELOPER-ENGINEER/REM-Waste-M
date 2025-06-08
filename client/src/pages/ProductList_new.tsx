import React, { useState, useEffect, useRef, useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowUp } from "lucide-react";

import { fetchProducts } from "@client/services/apiService";
import { useProductSelection } from "@client/context/ProductContext";
import { Product } from "@shared/types";

import ProductCard from "@client/components/ProductCard";
import StickyFooter from "@client/components/StickyFooter";
import Layout from "@client/layout/Layout";
import { Button } from "@client/components/ui/Button";
import ProductListLayout from "@client/components/ProductListLayout";

interface ProductSkeletonCardProps {
  count?: number;
}

const ProductSkeletonCard: React.FC<ProductSkeletonCardProps> = ({ count = 1 }) => {
  const skeletons = Array.from({ length: count }, (_, i) => (
    <div key={i} className="w-full p-2">
      <div className="w-full bg-gray-200 rounded-lg animate-pulse">
        <div className="w-full h-48 bg-gray-300 rounded-t-lg"></div>
        <div className="p-4">
          <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        </div>
      </div>
    </div>
  ));
  return <div className="flex flex-row">{skeletons}</div>;
};

interface ScrollToTopButtonProps {
  visible: boolean;
  onClick: () => void;
}

const ScrollToTopButton: React.FC<ScrollToTopButtonProps> = ({ visible, onClick }) => (
  <motion.div
    initial={{ y: 100, opacity: 0 }}
    animate={{ y: visible ? 0 : 100, opacity: visible ? 1 : 0 }}
    transition={{ duration: 0.3 }}
    className="fixed bottom-24 right-4 z-50"
  >
    <Button variant="primary" size="lg" onClick={onClick} className="rounded-full shadow-lg !p-4">
      <ArrowUp className="w-6 h-6" />
    </Button>
  </motion.div>
);

const ProductList: React.FC = () => {
  const { selectedProduct, selectProduct } = useProductSelection();
  const [isScrollButtonVisible, setScrollButtonVisible] = useState(false);
  const [columns, setColumns] = useState(3);
  const parentRef = useRef<HTMLDivElement>(null);

  const {
    data,
    error,
    isLoading,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  });

  const allProducts = useMemo(() => data?.pages.flatMap((page) => page.products) ?? [], [data]);

  const virtualizer = useVirtualizer({
    count: hasNextPage ? allProducts.length + 1 : allProducts.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 400, // Estimate row height
    overscan: 5,
  });

  useEffect(() => {
    const [lastItem] = [...virtualizer.getVirtualItems()].reverse();
    if (!lastItem) return;

    if (lastItem.index >= allProducts.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [
    hasNextPage,
    fetchNextPage,
    allProducts.length,
    isFetchingNextPage,
    virtualizer.getVirtualItems(),
  ]);

  const handleSelectProduct = (product: Product) => {
    selectProduct(selectedProduct?.id === product.id ? null : product);
  };

  useEffect(() => {
    const handleResize = () => {
      const breakpoint = getBreakpoint(window.innerWidth);
      setColumns(getColumnsForBreakpoint(breakpoint));
    };

    const handleScroll = () => {
      if (parentRef.current) {
        setScrollButtonVisible(parentRef.current.scrollTop > 300);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    parentRef.current?.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("resize", handleResize);
      parentRef.current?.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    parentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getBreakpoint = (width: number) => {
    if (width < 640) return "sm";
    if (width < 768) return "md";
    if (width < 1024) return "lg";
    return "xl";
  };

  const getColumnsForBreakpoint = (breakpoint: string) => {
    switch (breakpoint) {
      case "sm":
        return 1;
      case "md":
        return 2;
      case "lg":
        return 3;
      case "xl":
        return 4;
      default:
        return 3;
    }
  };

  return (
    <Layout
      title="Our Products"
      description="Browse our wide selection of products."
      loading={isLoading}
    >
      <ProductListLayout
        loading={isLoading}
        error={error?.message || null}
        hasSelection={!!selectedProduct}
      >
        <div ref={parentRef} className="h-full overflow-y-auto">
          <div className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
            <div
              className="absolute top-0 left-0 w-full"
              style={{
                transform: `translateY(${virtualizer.getVirtualItems()[0]?.start ?? 0}px)`,
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                if (virtualRow.index > allProducts.length - 1) {
                  return <ProductSkeletonCard key="loader" count={columns} />;
                }

                const productsInRow = allProducts.slice(
                  virtualRow.index * columns,
                  (virtualRow.index + 1) * columns
                );

                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={virtualizer.measureElement}
                    className="flex flex-row py-2"
                  >
                    {productsInRow.map((product) => (
                      <div
                        key={product.id}
                        className="w-full p-2"
                        style={{ width: `${100 / columns}%` }}
                      >
                        <ProductCard
                          product={product}
                          onSelect={() => handleSelectProduct(product)}
                          isSelected={selectedProduct?.id === product.id}
                        />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ProductListLayout>
      <StickyFooter selectedProduct={selectedProduct} onClear={() => selectProduct(null)} />
      <ScrollToTopButton visible={isScrollButtonVisible} onClick={scrollToTop} />
    </Layout>
  );
};

export default ProductList; 