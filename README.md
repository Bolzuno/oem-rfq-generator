# OEM hardware RFQ generator

Create a request for quotation (RFQ) with multiple parts, technical requirements, packaging, sample terms and delivery details. Copy the English request, download a CSV for comparison, or print a clean supplier letter.

[Open the tool](https://bolzuno.github.io/oem-rfq-generator/) · [Download the offline ZIP](https://github.com/Bolzuno/oem-rfq-generator/archive/refs/heads/main.zip) · [Example request](example.txt) · [Example CSV](example.csv)

![OEM hardware request editor and live supplier preview](preview.png)

## First request

1. For offline use, extract the ZIP and open `index.html`. Keep the other files beside it.
2. Click **Start blank**. The opening example contains fictional purchase details. Enter a product, quantity and unit. Add up to 20 parts.
3. State material, finish, key dimensions, tolerances and drawing revision. List the sample and packaging requirements. Specify the named place or port if selecting a delivery term. Confirm the commercial details separately with your supplier.
4. Check **Supplier preview**. Copy or download the request and send it using your preferred channel. Attach drawings separately.

**Save draft** stores an editable JSON file locally. Use **Open draft** to reopen it, or try [example.json](example.json). Incomplete drafts can be saved. Exporting the final document requires valid items and quantities.

## Privacy and data handling

The tool has no submit endpoint, analytics script or account requirement. Typing into the editor does not contact any supplier. There is no automatic backup. Keep exported files private, especially any specifications or contact details. Do not post real RFQs in public GitHub issues.

CSV contains one row per part. Project fields are repeated to keep filtered rows usable. Values are quoted, embedded line breaks are flattened and formula-like prefixes are escaped. JSON retains the original draft structure. Treat files from others as untrusted.

## Development

Plain HTML, CSS and JavaScript. Run the tests with Node.js 20 or later.

```sh
node --test test.cjs
```

Read the [OEM and private-label checklist](https://bolzuno.com/oem-odm.html?utm_source=github&utm_medium=referral&utm_campaign=hardware_tools&utm_content=rfq_readme) for examples of what a hardware supplier may need.

[MIT license](LICENSE) · [Brand notice](NOTICE.md) · [Contributing](CONTRIBUTING.md)
