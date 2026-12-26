# AI Shopping Readiness Score - Test Fixtures

These HTML fixtures demonstrate the T-03 check that detects hidden "Sold out" text in Dawn-based Shopify themes.

## Background

On 20 December 2026, Shopify merchants reported on [r/shopify](https://www.reddit.com/r/shopify/comments/1yppp52/psa_dawnbased_themes_print_sold_out_in_the_html/) that Dawn-based themes print "Sold out" in the raw product-page HTML even when the product is in stock. The text is hidden visually with CSS but stays in the markup, so AI shopping agents and crawlers that read the raw HTML may conclude the product is unavailable.

## The Bug

In Dawn's `snippets/price.liquid`, the badges are always rendered:

```liquid
{%- if show_badges -%}
  <span class="badge price__badge-sale color-{{ settings.sale_badge_color_scheme }}">
    {{ 'products.product.on_sale' | t }}
  </span>
  <span class="badge price__badge-sold-out color-{{ settings.sold_out_badge_color_scheme }}">
    {{ 'products.product.sold_out' | t }}
  </span>
{%- endif -%}
```

Visibility is controlled by CSS in `component-price.css`:
- `.price .price__badge-sold-out { display: none; }` — hidden by default
- `.price--sold-out .price__badge-sold-out { display: inline-block; }` — shown when sold out

## The Fix

Conditionally render the badges only when needed:

```liquid
{%- if show_badges -%}
  {%- if compare_at_price > price -%}
    <span class="badge price__badge-sale color-{{ settings.sale_badge_color_scheme }}">
      {{ 'products.product.on_sale' | t }}
    </span>
  {%- endif -%}
  {%- unless available -%}
    <span class="badge price__badge-sold-out color-{{ settings.sold_out_badge_color_scheme }}">
      {{ 'products.product.sold_out' | t }}
    </span>
  {%- endunless -%}
{%- endif -%}
```

## Fixtures

| File | Description | Expected T-03 Result |
|------|-------------|---------------------|
| `dawn-soldout-bug.html` | In-stock product with hidden "Sold out" text | **FAIL** |
| `dawn-soldout-fixed.html` | In-stock product with the fix applied | PASS |
| `dawn-soldout-legitimate.html` | Legitimately sold-out product | PASS |

## Check Logic

The T-03 check:
1. Reads the raw HTML of each product page
2. Looks for "Sold out" text (case-insensitive) in badge elements
3. Reads JSON-LD to determine if availability is InStock
4. **Fails** if "Sold out" text exists AND product is marked InStock
5. **Passes** if product is OutOfStock (legitimate) or no hidden sold-out text found
