import { FixedSizeList, type ListChildComponentProps } from "react-window";

interface Props<T> {
  items: T[];
  itemHeight: number;
  height: number;
  renderItem: (item: T, index: number) => React.ReactNode;
}

/**
 * Renders only the rows currently visible in the scroll viewport (plus a
 * small overscan buffer) instead of the entire list. Used for admin tables
 * (users, items) that can grow into the hundreds — without this, a 500-row
 * table would mount 500 DOM nodes at once regardless of what's on screen.
 */
export function VirtualizedList<T>({ items, itemHeight, height, renderItem }: Props<T>) {
  const Row = ({ index, style }: ListChildComponentProps) => <div style={style}>{renderItem(items[index], index)}</div>;

  return (
    <FixedSizeList height={height} width="100%" itemCount={items.length} itemSize={itemHeight} overscanCount={6}>
      {Row}
    </FixedSizeList>
  );
}
