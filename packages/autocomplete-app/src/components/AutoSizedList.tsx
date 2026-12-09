import { type Ref, useImperativeHandle } from "react";
import { List, type ListProps, useListRef } from "react-window";
import { twMerge } from "tailwind-merge";
import { useDynamicResizeObserver } from "../hooks/helpers";

type ResizeHandler = (size: { width?: number; height?: number }) => void;

type AutoSizedListProps<RowProps extends object> = Omit<
  ListProps<RowProps>,
  "listRef" | "onResize" | "rowHeight"
> & {
  ref?: Ref<AutoSizedHandleRef>;
  rowHeight: number;
  width?: number | string;
  onResize?: ResizeHandler;
};

export type AutoSizedHandleRef = {
  scrollToItem: (index: number) => void;
};

// List will attempt to be size (rowCount * rowHeight) but will shrink and
// scroll if necessary.
function AutoSizedList<RowProps extends object>({
  ref,
  onResize = undefined,
  width: desiredWidth = undefined,
  className,
  style,
  rowCount,
  rowHeight,
  ...props
}: AutoSizedListProps<RowProps>) {
  const {
    ref: wrapperRef,
    height,
    width,
  } = useDynamicResizeObserver<HTMLDivElement>({ onResize });

  // Scroll when selectedIndex changes.
  const listRef = useListRef(null);
  useImperativeHandle(
    ref,
    () => ({
      scrollToItem: (index) => {
        if (index >= 0 && index < rowCount) {
          listRef.current?.scrollToRow({ index, align: "smart" });
        }
      },
    }),
    [listRef, rowCount],
  );

  return (
    <div
      ref={wrapperRef}
      style={{
        flexBasis: rowCount * rowHeight,
      }}
      className="min-h-0 min-w-0 shrink"
    >
      <List
        listRef={listRef}
        rowCount={rowCount}
        rowHeight={rowHeight}
        className={twMerge("scrollbar-none", className)}
        style={{
          ...style,
          height: height || 0,
          width: desiredWidth === undefined ? width || 0 : desiredWidth,
        }}
        {...props}
      />
    </div>
  );
}

export default AutoSizedList;
