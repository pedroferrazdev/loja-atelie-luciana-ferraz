create table if not exists public.cart_items (
    user_id uuid not null references auth.users (id) on delete cascade,
    product_id text not null check (product_id in ('bolsa-a', 'bolsa-b', 'bolsa-c', 'bolsa-d', 'bolsa-e')),
    quantity integer not null default 1 check (quantity between 1 and 99),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    primary key (user_id, product_id)
);

alter table public.cart_items enable row level security;

revoke all on public.cart_items from anon;
grant select, insert, update, delete on public.cart_items to authenticated;

create policy "Users can read their own cart"
    on public.cart_items for select to authenticated
    using ((select auth.uid()) = user_id);

create policy "Users can add to their own cart"
    on public.cart_items for insert to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Users can update their own cart"
    on public.cart_items for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

create policy "Users can remove from their own cart"
    on public.cart_items for delete to authenticated
    using ((select auth.uid()) = user_id);

create or replace function public.add_to_cart(p_product_id text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    if p_product_id is null or p_product_id not in ('bolsa-a', 'bolsa-b', 'bolsa-c', 'bolsa-d', 'bolsa-e') then
        raise exception 'Invalid product';
    end if;

    insert into public.cart_items (user_id, product_id, quantity)
    values (auth.uid(), p_product_id, 1)
    on conflict (user_id, product_id)
    do update set
        quantity = least(public.cart_items.quantity + 1, 99),
        updated_at = now();
end;
$$;

revoke all on function public.add_to_cart(text) from public, anon;
grant execute on function public.add_to_cart(text) to authenticated;
