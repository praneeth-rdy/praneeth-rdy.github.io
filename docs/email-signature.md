# Email signature photo

The portrait in the first-contact email signature is served from this site, so
email apps load it by URL instead of carrying it as an attachment.

- File: `static/email/signature-photo.jpg`
- Live URL: https://praneeth-rdy.com/email/signature-photo.jpg
- Size: 132 x 132 px (3x, sharp on high-density screens), square, JPG under 15 KB, shown at 44 x 44

It lives in `static/`, not `src/content/images/`, so Gatsby copies it as is and
the URL never changes. Images under `src/` go through `gatsby-plugin-image` and
get hashed file names, which would break every signature already sent.

Do not rename, move or delete this file: old emails still point at it. To
change the photo, replace the file at the same path with another square JPG (88 to 132 px, under 15 KB).

Signature HTML for the image:

```html
<img
  src="https://praneeth-rdy.com/email/signature-photo.jpg"
  width="44"
  height="44"
  alt="Praneeth Reddy Kolanu"
  style="display:block;border-radius:50%;border:0"
/>
```

Two signatures exist (see the brand book): everyday (sky bar, no image) and
first contact (this photo). Neither names an employer or role.
