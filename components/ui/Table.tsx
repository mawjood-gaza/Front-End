import type { HTMLAttributes, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

export function Table({
  className = "",
  children,
  ...rest
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border-default bg-surface-default">
      <table
        className={`w-full border-collapse text-start ${className}`}
        {...rest}
      >
        {children}
      </table>
    </div>
  );
}

export function THead({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={`border-b border-border-subtle bg-background-secondary/50 ${className}`}
      {...rest}
    >
      {children}
    </thead>
  );
}

export function TBody({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={className} {...rest}>
      {children}
    </tbody>
  );
}

export function TRow({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={`border-b border-border-subtle transition-colors last:border-b-0 hover:bg-surface-elevated/40 ${className}`}
      {...rest}
    >
      {children}
    </tr>
  );
}

export function THCell({
  className = "",
  children,
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 text-start text-label-sm whitespace-nowrap text-text-secondary ${className}`}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TCell({
  className = "",
  children,
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={`px-4 py-3.5 text-start text-body text-text-primary ${className}`}
      {...rest}
    >
      {children}
    </td>
  );
}
