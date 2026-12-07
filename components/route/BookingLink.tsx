"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

type Props = {
  hash: string;
  anchor: string;
  className?: string;
  children: React.ReactNode;
  pickup: string;
  dropoff: string;
  service: string;
};

function scrollToForm(event: React.MouseEvent<HTMLAnchorElement>, anchor: string) {
  const form = document.getElementById(anchor);
  if (!form) return;
  event.preventDefault();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hrefFor(search: string, props: Props) {
  const next = new URLSearchParams(search);
  next.set("pickup", props.pickup);
  next.set("dropoff", props.dropoff);
  next.set("service", props.service);
  const query = next.toString();
  return query ? `/?${query}#${props.hash}` : `/#${props.hash}`;
}

function BookingLinkInner(props: Props) {
  const params = useSearchParams();
  return <a className={props.className} href={hrefFor(params.toString(), props)} onClick={(event) => scrollToForm(event, props.anchor)}>{props.children}</a>;
}

export function BookingLink(props: Props) {
  return (
    <Suspense fallback={<a className={props.className} href={hrefFor("", props)} onClick={(event) => scrollToForm(event, props.anchor)}>{props.children}</a>}>
      <BookingLinkInner {...props} />
    </Suspense>
  );
}
