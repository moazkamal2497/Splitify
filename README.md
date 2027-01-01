# Splitify

**Split. Calculate. Share.**

A bill splitter for the phone. Enter what each person ordered, or split the total equally, and see what everyone owes with service, tax and delivery included.

**[Open Splitify](https://moazkamal2497.github.io/Splitify/)**

<!-- Uncomment after uploading the screenshot:
<img src="screenshots/individual-mode.png" alt="Splitify showing each person's share" width="300">
-->

## Features

- **By order:** add each person's items and get their share. You can edit anyone after adding them.
- **Equally:** enter the bill and the number of people, or choose a group.
- **Receipt:** photograph a receipt, or choose a screenshot of a delivery order. Check the items, then tap who had what. People can share an item.
- **Groups:** save the friends you go out with, and use their names in any bill without typing them again.
- **Service and tax:** change either percentage or switch it off. The defaults are 12% service and 14% tax.
- **Delivery, discount and tip:** each one is shared by what everyone ordered. If they are on the receipt, they are filled in for you.
- **Clear breakdown:** see the subtotal, everything added to it or taken off, and the total, per person and for the whole bill.
- **Send the bill:** send everyone's shares, or one person's, on WhatsApp or another app. Choose who paid, and the messages say where to send the money, with that person's InstaPay details.
- **Who has paid back:** tap everyone who has paid their share, and see how much is left. If a share changes after someone has paid, you see the difference.
- **Saved bills:** every bill stays on your device until you delete it, with what is still owed on it. Open an old one to check it, change it or send it again. If the app closes halfway, you carry on from the same place.
- **Password:** everyone chooses their own password for the saved bills on their device. You can also hide the button, and then open the page by tapping the Splitify title five times.
- **Backup:** save every bill and group to a file and keep it somewhere safe. Restoring it, on the same phone or a new one, adds the missing ones and leaves the others as they are.
- **Light and dark:** switch with the sun and moon buttons. Your choice is remembered, and until you pick one the design follows your device setting.
- **Arabic and English:** switch with one button. Arabic runs right to left, and your choice is remembered.
- **Installable:** add it to your phone's home screen. After the first visit, it opens at once, even without an internet connection.
- **Any screen size:** the layout adapts to phones and computers.

Amounts are shown in Egyptian pounds (EGP).

## How the total is calculated

The discount comes off first. Tax is applied after service is added:

```
net     = subtotal - discount
service = net × service %
tax     = (net + service) × tax %
total   = net + service + tax + delivery + tip
```

For example, a 100 EGP order becomes 100 + 12 + 15.68 = **127.68 EGP**.

## Run it locally

Download the repository and open `index.html` in a browser. There is nothing to install. Everything except reading a receipt photo works without an internet connection.

## Built with

HTML, CSS and JavaScript with no frameworks, hosted on GitHub Pages. Receipts are read by a small [online reader](worker/README.md) on Cloudflare Workers AI, or on the device with [Tesseract.js](https://github.com/naptha/tesseract.js) when it isn't available.

## Good to know

Names, groups, amounts and InstaPay details are saved only in your browser, on your device. They stay there until you delete them, clear the browser's data or remove the app. Safari may also clear them after a week without using Splitify, unless it's on your home screen. A backup file holds the same names and details, so share it only with yourself.

The password keeps the saved bills from someone else holding your device. It doesn't encrypt them, so it isn't protection against an expert with time and the right tools. If you forget it, you can choose a new one after three days, and the bills stay.

Receipt photos are sent to Cloudflare to be read, and Splitify doesn't keep them.

Receipt reading makes mistakes, especially with faded or badly lit photos, so check the items before splitting the bill. Splitify warns you when they don't match the total on the receipt.

Made by Moaaz Kamal.
