// Receipt mode: photograph a receipt, check the items, then choose who had what.
// Loaded before the main script in index.html, and uses its helpers ($, t, formatMoney, calculateBill...).

// Addresses of the online reader (see worker/README.md). Some networks block one of them, so the first to answer
// is used. When the list is empty or none answers, receipts are read on the device.
const RECEIPT_READER_URLS = ['https://splitify-receipt.moazkamal2497.workers.dev/'];

const RECEIPT_TEXT = {
    en: {
        receiptMode: 'Receipt',
        scanTitle: 'Scan the receipt',
        takePhoto: 'Take a photo',
        choosePhoto: 'Choose a photo',
        typeItems: 'Type the items instead',
        photoTip: 'Lay the receipt flat in good light and fill the frame with it.',
        screenshotTip: 'Ordered delivery? Choose a screenshot of the order.',
        privacyOnline: 'The photo is sent to Cloudflare to be read. Splitify doesn\'t keep it.',
        privacyDevice: 'The photo stays on your device. The first scan downloads the reader, about 8 MB.',
        preparing: 'Preparing the photo…',
        reading: 'Reading the receipt…',
        readingDevice: percent => `Reading on your device… ${percent}%`,
        cancelScan: 'Cancel',
        photoError: 'That photo couldn\'t be opened. Try another one.',
        readError: 'The receipt couldn\'t be read. Try a clearer photo, or type the items.',
        readerError: 'The reader couldn\'t be downloaded. Connect to the internet and try again, or type the items.',
        readerUnreachable: 'The accurate online reader couldn\'t be reached, so your phone read this one.',
        readerSlow: 'The accurate online reader took too long, so your phone read this one.',
        readerFailed: 'The accurate online reader had a problem, so your phone read this one.',
        tryOnline: 'Try again',
        reviewTitle: 'Check the items',
        checkCarefully: 'This was read on your device, so check every name and price.',
        checkMarked: 'Items with a coloured edge weren\'t clear. Check those first, then the rest.',
        totalUnsure: 'The total matches, but some prices weren\'t clear. Check the marked items.',
        itemName: 'Item name',
        itemColumn: 'Item',
        unitPrice: 'Price',
        quantity: 'Qty',
        lineTotal: 'Total',
        removeNamed: name => `Remove ${name}`,
        addRow: 'Add an item',
        itemsTotal: 'Items total',
        withFees: 'With everything added',
        receiptTotal: 'Total on the receipt',
        totalMatches: 'The items match the receipt total.',
        totalDiffers: amount => `There's a difference of ${amount}. Check the prices, then the service, tax, delivery and discount below.`,
        rounding: 'Rounding',
        reviewError: 'Give every item a name and a price.',
        chooseWho: 'Choose who had what',
        startOver: 'New receipt',
        guestsTitle: 'Who was there?',
        guestName: 'Name',
        addGuest: 'Add',
        duplicateGuest: 'That name is already there.',
        assignTitle: 'Who had what?',
        assignTip: 'Tap everyone who had an item. If more than one person is chosen, they split it.',
        everyone: 'Everyone',
        splitUnits: count => `Split into ${count}`,
        editItems: 'Edit items',
        eachShare: amount => `${amount} each`,
        emptyScan: 'Scan a receipt to see what everyone owes.',
        emptyReview: 'Check the items first, then choose who had what.',
        emptyAssign: 'Add the people, then tap who had each item.',
        unassigned: (count, amount) => `${count} ${count === 1 ? 'item has' : 'items have'} nobody chosen: ${amount} not counted yet.`,
        allAssigned: 'Every item is shared out.',
    },
    ar: {
        receiptMode: 'الفاتورة',
        scanTitle: 'تصوير الفاتورة',
        takePhoto: 'صوّر الفاتورة',
        choosePhoto: 'اختر صورة',
        typeItems: 'اكتب الأصناف بنفسك',
        photoTip: 'افرد الفاتورة في إضاءة كويسة، وخليها تملأ الصورة.',
        screenshotTip: 'طالب توصيل؟ اختار صورة لشاشة الطلب.',
        privacyOnline: 'الصورة بتتبعت لـCloudflare عشان تتقري، وSplitify مش بيحتفظ بيها.',
        privacyDevice: 'الصورة بتفضل على جهازك. أول مرة بس بينزّل أداة القراءة، حوالي 8 ميجا.',
        preparing: 'جارٍ تجهيز الصورة…',
        reading: 'جارٍ قراءة الفاتورة…',
        readingDevice: percent => `جارٍ القراءة على جهازك… ${percent}%`,
        cancelScan: 'إلغاء',
        photoError: 'الصورة لم تفتح. جرّب صورة أخرى.',
        readError: 'لم نتمكن من قراءة الفاتورة. جرّب صورة أوضح، أو اكتب الأصناف.',
        readerError: 'تعذر تنزيل أداة القراءة. اتصل بالإنترنت وجرّب مرة أخرى، أو اكتب الأصناف.',
        readerUnreachable: 'القراءة الأدق على الإنترنت مش واصلة، فالموبايل هو اللي قرا الفاتورة.',
        readerSlow: 'القراءة الأدق على الإنترنت اتأخرت، فالموبايل هو اللي قرا الفاتورة.',
        readerFailed: 'حصلت مشكلة في القراءة الأدق على الإنترنت، فالموبايل هو اللي قرا الفاتورة.',
        tryOnline: 'حاول مرة أخرى',
        reviewTitle: 'مراجعة الأصناف',
        checkCarefully: 'القراءة تمت على جهازك، فراجع كل اسم وسعر.',
        checkMarked: 'الأصناف اللي عليها خط ملوّن مكانتش واضحة. راجعها الأول، وبعدها الباقي.',
        totalUnsure: 'الإجمالي مطابق، لكن فيه أسعار مكانتش واضحة. راجع الأصناف المعلّمة.',
        itemName: 'اسم الصنف',
        itemColumn: 'الصنف',
        unitPrice: 'السعر',
        quantity: 'الكمية',
        lineTotal: 'الإجمالي',
        removeNamed: name => `حذف ${name}`,
        addRow: 'إضافة صنف',
        itemsTotal: 'مجموع الأصناف',
        withFees: 'مع كل الإضافات',
        receiptTotal: 'الإجمالي في الفاتورة',
        totalMatches: 'الأصناف مطابقة لإجمالي الفاتورة.',
        totalDiffers: amount => `فيه فرق ${amount}. راجع الأسعار، وبعدها الخدمة والضريبة والتوصيل والخصم تحت.`,
        rounding: 'فرق تقريب',
        reviewError: 'اكتب لكل صنف اسمًا وسعرًا.',
        chooseWho: 'اختر من طلب إيه',
        startOver: 'فاتورة جديدة',
        guestsTitle: 'مين كان موجود؟',
        guestName: 'الاسم',
        addGuest: 'إضافة',
        duplicateGuest: 'الاسم موجود بالفعل.',
        assignTitle: 'مين طلب إيه؟',
        assignTip: 'اضغط على كل من أكل من الصنف. لو أكثر من شخص، يتقسم بينهم.',
        everyone: 'الكل',
        splitUnits: count => `تقسيم إلى ${count}`,
        editItems: 'تعديل الأصناف',
        eachShare: amount => `${amount} لكل واحد`,
        emptyScan: 'صوّر الفاتورة لتعرف المطلوب من كل شخص.',
        emptyReview: 'راجع الأصناف أولًا، ثم اختر من طلب إيه.',
        emptyAssign: 'أضف الأشخاص، ثم اختر من طلب كل صنف.',
        unassigned: (count, amount) => `أصناف لم يتم اختيار أحد لها: ${count}، بقيمة ${amount} غير محسوبة.`,
        allAssigned: 'كل الأصناف اتوزعت.',
    },
};

const emptyReceipt = () => ({
    step: 'scan', // scan, review, assign
    status: null, // While reading: { key, value }
    error: '',
    readOnDevice: false,
    onlineProblem: '', // Why the online reader wasn't used
    onlineDetail: '', // The browser's own words for it
    // { name, unit, quantity, price, guests }. `price` is for the whole line, and null while empty.
    // Receipts round it, so it isn't always exactly unit × quantity. `guests` is a Set of guest ids
    items: [],
    total: null, // Total printed on the receipt, if it was read
    printed: {}, // The other amounts printed on it: subtotal, service, tax, discount, delivery, tip
    guests: [], // { id, name, paid }. `paid` is how much they have paid back, if they have
});

let receipt = emptyReceipt();
let readingJob = 0; // Goes up with every photo, so a cancelled one is ignored
let nextGuestId = 1;
let lastFile = null; // To read the same photo again

// How long to wait for the online reader, in milliseconds
const REACH_PATIENCE = 12000; // To reach it, before reading on the device as well
const READ_PATIENCE = 15000; // For its answer, once reached, before the same
const LAST_PATIENCE = 20000; // For its answer, once the device has finished

const escapeAttribute = text => escapeHtml(text).replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// ---- Reading the photo ----

async function readPhoto(file) {
    if (!file) return;
    const job = ++readingJob;
    const show = (key, value) => {
        if (job !== readingJob) return;
        receipt.status = { key, value };
        renderReceipt();
    };

    lastFile = file;
    receipt.error = '';
    show('preparing');

    let reading = null;
    let error = 'readError';
    try {
        reading = await readBestWay(await loadPhoto(file), show);
    } catch (problem) {
        if (problem && problem.message === 'photo') error = 'photoError';
        else if (!navigator.onLine || (problem && problem.message === 'reader')) error = 'readerError';
    }
    if (job !== readingJob) return;

    receipt.status = null;
    if (reading && reading.result.items.length > 0) withFees('receipt', () => useReading(reading));
    else receipt.error = error;
    renderReceipt();
}

const wait = time => new Promise(resolve => setTimeout(resolve, time));

// The online reader is more accurate, so it goes first. When it can't be reached or is slow, start reading
// on the device too, keep trying, and use the online answer if it arrives in time
async function readBestWay(photo, show) {
    const readHere = () => {
        show('readingDevice', 0);
        return readOnThisDevice(photo, percent => show('readingDevice', percent));
    };
    if (RECEIPT_READER_URLS.length === 0) return { result: await readHere(), onDevice: true };

    show('reading');
    const search = { reached: false, stopped: false, problem: '' };
    const online = (async () => {
        const url = await reachReader(search);
        if (!url) return null;
        const result = await readOnline(photo, url);
        return result.items.length > 0 ? result : null;
    })().catch(problem => {
        search.problem = describeProblem(problem);
        return null;
    });

    // An answer is a reading, or null when the reader had a problem. No answer yet is undefined
    let answer = await Promise.race([online, wait(REACH_PATIENCE)]);
    if (answer === undefined && search.reached) answer = await Promise.race([online, wait(READ_PATIENCE)]);
    if (answer) return { result: answer, onDevice: false };

    const device = readHere().catch(failure => ({ items: [], failure }));
    const result = await Promise.race([online.then(late => late || device), device]);
    if (answer === undefined) {
        const patience = result.failure ? READ_PATIENCE : search.reached ? LAST_PATIENCE : 0;
        const late = await Promise.race([online, wait(patience)]);
        if (late) return { result: late, onDevice: false };
        answer = late;
    }
    search.stopped = true;
    if (result.failure) throw result.failure;

    const problem = !search.reached ? 'readerUnreachable' : answer === null ? 'readerFailed' : 'readerSlow';
    return { result, onDevice: true, problem, detail: search.problem };
}

const describeProblem = problem => `${(problem && problem.name) || 'Error'}: ${(problem && problem.message) || problem}`.slice(0, 80);

// Safari can hang a request that starts just after the camera closes (Apple forum thread 771127), so wait a
// moment, give each try a short time, and start a new one. Any answer will do, even a refusal
async function reachReader(search) {
    for (let pause = 700; !search.stopped; pause = 2000) {
        await wait(pause);
        const stop = new AbortController();
        const timer = setTimeout(() => stop.abort(), 4000);
        try {
            const url = await Promise.any(RECEIPT_READER_URLS.map(address =>
                fetch(address, { mode: 'no-cors', cache: 'no-store', signal: stop.signal }).then(() => address)));
            search.reached = true;
            search.problem = '';
            return url;
        } catch (problem) {
            search.problem = describeProblem(problem.errors ? problem.errors[0] : problem);
        } finally {
            clearTimeout(timer);
        }
    }
    return null;
}

// A reader can list the delivery fee or a tip among the items, but nobody ordered those
function takeExtras(reading) {
    const result = { ...reading, items: [] };
    reading.items.forEach(item => {
        const kind = extraKind(item.name);
        if (kind !== 'delivery' && kind !== 'tip') result.items.push(item);
        else if (!reading[kind]) result[kind] = roundMoney((result[kind] || 0) + item.price) || null;
    });
    return result.items.length > 0 ? result : reading;
}

function useReading({ result: reading, onDevice, problem = '', detail = '' }) {
    const result = takeExtras(reading);
    const { service, tax, discount, delivery, tip } = result;
    // Another reading of the same photo replaces the amounts from the one before, but not typed ones
    Object.entries({ discount, delivery, tip }).forEach(([kind, amount]) => {
        if (amount || receipt.printed[kind]) changeFees({ [kind + 'Amount']: amount ? amount.toFixed(2) : '' });
    });
    if (delivery) changeFees({ isDelivery: true });

    receipt.items = result.items.map(item => ({
        name: item.name,
        price: roundMoney(item.price),
        unit: item.unit || roundMoney(item.price / (item.quantity || 1)),
        quantity: item.quantity || 1,
        unsure: item.unsure,
        guests: new Set(),
    }));
    receipt.total = result.total || null;
    receipt.printed = { subtotal: result.subtotal, service, tax, discount, delivery, tip };
    receipt.readOnDevice = onDevice;
    receipt.onlineProblem = problem;
    receipt.onlineDetail = detail;
    receipt.step = 'review';

    // Take service and tax from the receipt. Switch off one that isn't printed: the online reader says so,
    // or the total is explained without it
    const sum = sumPrices(receipt.items);
    const isPrinted = amount => Math.abs(result.subtotal - amount) <= 1;
    // Some receipts print the subtotal after the discount, or with the delivery fee in it
    const isOther = (discount && isPrinted(sum - discount)) || (delivery && isPrinted(sum + delivery));
    const subtotal = result.subtotal && !isOther ? result.subtotal : sum;
    const net = subtotal - (discount || 0);
    const explained = net + (service || 0) + (tax || 0) + (delivery || 0) + (tip || 0);
    const noFees = !onDevice || (result.total !== null && Math.abs(result.total - explained) < subtotal * 0.08);
    setPercents(result, net, noFees);
}

// Tax is applied after service
function setPercents({ service, tax }, net, switchOffIfMissing) {
    setFee('service', service, net, switchOffIfMissing);
    setFee('tax', tax, net + roundMoney(net * getPercent('service') / 100), switchOffIfMissing);
}

function setFee(name, amount, base, switchOffIfMissing) {
    const exact = base > 0 ? amount / base * 100 : 0;
    if (exact > 40) return; // Misread, so leave the percentage as it was
    if (exact > 0) {
        const whole = Math.round(exact);
        const isWhole = Math.abs(exact - whole) < 0.1; // The receipt rounds the amount
        changeFees({ [name + 'Percent']: isWhole ? String(whole) : exact.toFixed(2), [name + 'Toggle']: true });
    } else if (switchOffIfMissing) {
        changeFees({ [name + 'Toggle']: false });
    }
}

// Draw the photo at a readable size, turned the right way up
async function loadPhoto(file) {
    let bitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
        throw new Error('photo');
    }
    const scale = Math.min(1, 1500 / Math.min(bitmap.width, bitmap.height), 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
}

async function readOnline(photo, url) {
    // Only the paper, enlarged: with the table around it, a tilted receipt can be read one row off.
    // A bigger or finer picture reads the same, but takes twice as long to send
    const paper = cropToPaper(photo);
    const scale = Math.min(2.2, 1200 / paper.width, 2400 / paper.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(paper.width * scale);
    canvas.height = Math.round(paper.height * scale);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(paper, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.7));
    // Safari can lose a file sent from a page with a service worker (WebKit bug 319985), so send its bytes
    const bytes = await blob.arrayBuffer();
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: bytes,
        signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error(`Reader answered ${response.status}`);
    const reading = cleanReading(await response.json());
    reading.items.forEach(item => { item.name = correctMenuWords(item.name); });
    return reading;
}

// Never trust the shape of what a reader returns
function cleanReading(data) {
    const amount = value => (Number.isFinite(value) && value > 0 && value < 1e7 ? value : null);
    const items = (Array.isArray(data && data.items) ? data.items : [])
        .filter(item => item && typeof item.name === 'string' && item.name.trim() && (item.price === 0 || amount(item.price)))
        .slice(0, 100)
        .map(item => ({
            name: item.name.trim().slice(0, 80),
            price: item.price,
            unit: amount(item.unit),
            unsure: item.unsure === true,
            quantity: Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 50 ? item.quantity : 1,
        }));
    return {
        items,
        subtotal: amount(data.subtotal),
        service: amount(data.service),
        tax: amount(data.tax),
        discount: amount(data.discount),
        delivery: amount(data.delivery),
        tip: amount(data.tip),
        total: amount(data.total),
    };
}

// ---- Reading without the online reader: free, private, less accurate ----

const TESSERACT = {
    src: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js',
    integrity: 'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM',
};

function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = TESSERACT.src;
        script.integrity = TESSERACT.integrity;
        script.crossOrigin = 'anonymous';
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(new Error('reader')); };
        document.head.append(script);
    });
}

async function readOnThisDevice(canvas, onProgress) {
    await loadTesseract();
    // One count for up to six readings: three ways, each read twice. It ends early when one adds up
    let part = 0;
    let shown = 0;
    const worker = await Tesseract.createWorker(['eng', 'ara'], 1, {
        logger: ({ status, progress }) => {
            if (status !== 'recognizing text') return;
            const percent = Math.min(99, Math.round((part + progress) / 6 * 100));
            if (percent > shown) onProgress(shown = percent);
        },
    });
    const useLanguages = async languages => {
        await worker.reinitialize(languages, 1);
        await worker.setParameters({ tessedit_pageseg_mode: '6' });
    };
    const readRows = async (image, options) => {
        const { data } = await worker.recognize(image, options, { text: true, blocks: true });
        const lines = (data.blocks || []).flatMap(block => block.paragraphs).flatMap(paragraph => paragraph.lines);
        return lines.map(line => ({
            text: line.text,
            words: line.words.map(({ text, confidence }) => ({ text, confidence })),
            middle: (line.bbox.y0 + line.bbox.y1) / 2,
            height: line.bbox.y1 - line.bbox.y0,
        }));
    };
    const read = async image => parseReceiptLines(await readRows(image, { rotateAuto: true }));
    const readCloser = async (image, top, bottom) => {
        const rows = await readRows(enlargeStrip(image, top, bottom), {});
        return rows.map(row => normalizeLine(row.text));
    };
    try {
        await worker.setParameters({ tessedit_pageseg_mode: '6' });
        // If the items don't add up to the printed total, try another way and keep the closest reading
        let best = null;
        for (const [way, prepare] of [
            photo => removeLines(sharpenForReading(photo, 1700)),
            photo => removeLines(sharpenForReading(photo, 1900)),
            cropToPaper,
        ].entries()) {
            part = way * 2;
            const image = prepare(canvas);
            let reading = await read(image);

            // Arabic comes out cleaner when only Arabic is expected, so read it again and combine the two
            if (reading.items.some(item => arabicLetters(item.name) > 0)) {
                part++;
                await useLanguages(['ara']);
                reading = combineReadings(reading, await read(image));
                await useLanguages(['eng', 'ara']);
            }
            if (!best || distanceFromTotal(reading) < distanceFromTotal(best.reading)) best = { reading, image };
            if (isClose(best.reading)) break;
        }
        part = 6; // Only small details are left
        await readMissingAmounts(best.reading, (top, bottom) => readCloser(best.image, top, bottom));
        const mostlyArabic = best.reading.items.filter(item => arabicLetters(item.name) >= 3).length >= best.reading.items.length / 3;
        // A discount of 0.00 looks like something free
        best.reading.items = best.reading.items.filter(item => !(item.free && /خصم|discount/i.test(item.name)));
        best.reading.items.forEach((item, index) => {
            // On an Arabic receipt, a few odd Latin letters are a misread name
            const isGarbled = item.score < 150 && (mostlyArabic ? arabicLetters(item.name) < 3 : letterCount(item.name) < 3);
            item.name = isGarbled ? t('item', index + 1) : correctMenuWords(item.name);
            item.unit = printedUnitPrice(item);
            item.unsure = isGarbled || (!item.free && !trustedPrices(item).includes(item.price));
        });
        return cleanReading(checkExtras(best.reading));
    } finally {
        await worker.terminate();
    }
}

// The price of one, when the line shows it next to the total
function printedUnitPrice({ price, prices, quantity }) {
    if (quantity === 1) return price;
    return prices.find(unit => unit !== price && Math.abs(unit * quantity - price) <= quantity * 0.01 + 0.001) || null;
}

function enlargeStrip(image, top, bottom) {
    const scale = 1.2;
    const margin = 20;
    const from = Math.max(0, top);
    const height = Math.min(image.height, bottom) - from;
    const strip = document.createElement('canvas');
    strip.width = Math.round(image.width * scale) + margin * 2;
    strip.height = Math.round(height * scale) + margin * 2;
    const context = strip.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, strip.width, strip.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, from, image.width, height, margin, margin, image.width * scale, height * scale);
    return strip;
}

// Large print and boxes are sometimes skipped. Look closer at a fee without an amount, and at the biggest
// gap under the fees, where the total usually is. A new amount counts only if it fits the others
async function readMissingAmounts(reading, readStrip) {
    const { guessed, feeRows, lines } = reading;
    if (!guessed || !reading.subtotal) return;
    const amountsIn = texts => texts.flatMap(text => possiblePrices(text, true));

    for (const fee of ['service', 'tax']) {
        const row = feeRows[fee];
        if (!guessed.has(fee) || !row) continue;
        const found = amountsIn(await readStrip(row.middle - row.height * 0.8, row.middle + row.height * 0.8))
            .find(amount => Math.abs(amount - reading[fee]) <= Math.max(1, reading[fee] * 0.03));
        if (found) {
            reading[fee] = found;
            guessed.delete(fee);
        }
    }

    if (guessed.has('total')) {
        const lastFee = Math.max(...Object.values(feeRows).filter(Boolean).map(row => row.middle));
        const below = lines.filter(row => row.middle >= lastFee).sort((a, b) => a.middle - b.middle);
        const gaps = below.slice(1).map((row, index) => ({
            top: below[index].middle + below[index].height / 2,
            bottom: row.middle - row.height / 2,
        })).sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top));
        if (gaps.length === 0 || gaps[0].bottom - gaps[0].top < 40) return;
        const found = amountsIn(await readStrip(gaps[0].top, gaps[0].bottom))
            .find(amount => Math.abs(amount - reading.total) <= 1);
        if (found) {
            reading.total = found;
            guessed.delete('total');
        }
    }
}

const arabicLetters = text => (text.match(/[\u0600-\u06ff]/g) || []).length;

// Join two readings of the same photo, line by line. The printed total then settles which prices are right
function combineReadings(first, second) {
    const nearest = (list, item) => list
        .filter(other => Math.abs(other.middle - item.middle) < Math.max(other.height, item.height) * 0.4)
        .sort((a, b) => Math.abs(a.middle - item.middle) - Math.abs(b.middle - item.middle))[0];
    const others = [...second.items];
    const mostlyArabic = first.items.filter(item => arabicLetters(item.name) > 0).length > first.items.length / 2;
    const addsUp = distanceFromTotal(first) <= 1;
    const items = first.items.map(item => {
        const sameLine = nearest(second.lines, item);
        const again = sameLine ? readBestName(sameLine) : { name: '', score: 0 };
        const mayReplace = arabicLetters(again.name) >= 3 && (mostlyArabic || arabicLetters(item.name) > 0);
        const { name, score } = mayReplace && again.score > item.score ? again : item;
        const other = nearest(others, item);
        if (other) others.splice(others.indexOf(other), 1);
        if (addsUp || item.free) return { ...item, name, score };
        const more = other ? other.prices : [0]; // Seen once, so it may be a stray mark
        const inBoth = item.prices.filter(price => more.includes(price));
        return {
            ...item,
            name,
            score,
            text: other ? `${item.text} ${other.text}` : item.text,
            prices: [...new Set([...inBoth, ...item.prices, ...more])],
        };
    });
    if (addsUp) return { ...first, items };

    // Rows only the second reading found, if they sit among the items
    others
        .filter(item => item.middle > first.itemsFrom && item.middle < first.itemsTo && !item.free)
        .forEach(item => {
            const sameLine = nearest(first.lines, item);
            const again = sameLine ? readBestName(sameLine) : { score: 0 };
            const { name, score } = again.score > item.score ? again : item;
            items.push({ ...item, name, score, prices: [...item.prices, 0] });
        });
    items.sort((a, b) => a.middle - b.middle);
    items.forEach(item => { item.price = item.prices[0]; });

    const result = { ...first, items };
    ['subtotal', 'service', 'tax', 'discount', 'delivery', 'tip', 'total'].forEach(key => {
        const useSecond = second[key] && !second.guessed.has(key) && (!first[key] || first.guessed.has(key));
        if (useSecond) result[key] = second[key];
        if (useSecond) result.guessed.delete(key);
    });
    matchPricesToTotal(result);
    result.items = result.items.filter(item => item.price > 0 || item.free);
    result.items.forEach(item => { item.quantity = checkQuantity(item); });
    return result;
}

// The item name on a line, leaving out words the reader wasn't sure of. The score says how far to trust it
function readBestName(row) {
    const words = (row.words || []).map(word => ({ ...word, text: normalizeLine(word.text) })).filter(word => word.text);
    const isWord = word => letterCount(word.text) >= 2 && !/^(?:لا|egp)$/i.test(word.text);
    const sure = words.filter(word => isWord(word) && word.confidence >= 60);
    const isKnown = word => knownWords.has(plainArabic(correctMenuWords(word.text)));
    const kept = sure.length > 0 ? words.filter(word => !isWord(word) || word.confidence >= 45 || isKnown(word)) : words;
    const text = words.length > 0 ? normalizeLine(kept.map(word => word.text).join(' ')) : row.text;
    const { name } = readName(text);
    const score = kept.filter(isWord).reduce((sum, word) => sum + letterCount(word.text) * (word.confidence - 45), 0);
    // Quantities come from the full line, because a skipped word can hide the × sign
    return { name, quantity: readName(row.text).quantity, score };
}

// Common words on Egyptian menus, to repair a word that is one letter off
const MENU_WORDS = `مياه معدنيه صغيره كبيره متوسطه صغير كبير وسط سلطه سلطات خضراء بلدي طحينه باباغنوج حمص تومية مخلل عيش
خبز باسكت ارز بسمتي مكرونه شعريه كشري عدس شوربه ملوخيه باميه كفته كباب كبده سجق حواوشي شاورما شيش طاووق فراخ فرخه دجاج
بانيه صدر ورك جناح دبوس مشوي مشكل محمر مقلي مندي مظبي كبسه برياني مسلوق لحمه ضاني بتلو كندوز موزه ريش ستيك اسكالوب بشاميل
طاجن سمك جمبري كاليماري سبيط بوري بلطي فيليه تونه بيتزا فطيره فطير جبنه شيدر موتزاريلا رومي بيضه بيض احمر سايب طعميه فلافل
بطاطس بطاطا باذنجان محشي ورق عنب زيتون خيار طماطم بصل صوص كاتشب مايونيز اضافه اضافي زياده بدون عادي سبايسي عائلي قهوه تركي
شاي نعناع لبن سحلب نسكافيه لاتيه كابتشينو عصير برتقال مانجو فراوله جوافه ليمون رمان بطيخ كولا بيبسي سبرايت فانتا كيك تشيز بلو
بيري شوكولاته نوتيلا وافل كنافه بسبوسه قطايف باللبن مهلبيه زبادي يوناني ساده بالفواكه توست بالرده بسكويت ويفر محشو بكريمه خدمه
توصيل وجبه ساندوتش رغيف طبق اطفال جهينه دانون انواع مشوية محمرة مقلية مسلوقة مشكلة محشوة محشية بلدية عادية عائلية اضافية
تركية يونانية رومية دجاجة مشاوي ساندوتشات مانجا`.split(/\s+/);

const plainArabic = word => word.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ـ/g, '');
const knownWords = new Set(MENU_WORDS.map(plainArabic));

// English words that often come out joined, such as "icesalted"
const ENGLISH_WORDS = new Set(`ice iced hot cold salted caramel vanilla chocolate mocha latte coffee tea milk cream cheese
cake chicken beef grilled fried crispy mixed grill salad soup rice pasta pizza burger fries french garlic bread butter
lemon mint orange mango juice water large small medium double single extra white dark plain spicy sweet
cheesecake cheeseburger beefburger milkshake milktea`.split(/\s+/));

function correctMenuWords(name) {
    return name.replace(/[a-z]{6,}/gi, word => {
        const lower = word.toLowerCase();
        if (ENGLISH_WORDS.has(lower)) return word;
        for (let i = 3; i <= lower.length - 3; i++) {
            const isTwoWords = ENGLISH_WORDS.has(lower.slice(0, i)) && ENGLISH_WORDS.has(lower.slice(i));
            if (isTwoWords) return `${word.slice(0, i)} ${word.slice(i)}`;
        }
        return word;
    }).replace(/(^|\s)بلو ب[\u0621-\u064a]{2,4}(?=\s|$)/g, '$1بلو بيري').replace(/[\u0621-\u064a]{4,}/g, word => {
        const plain = plainArabic(word);
        if (plain === 'زيادي') return 'زبادي'; // Not a word, and as close to زياده
        if (knownWords.has(plain)) return word;
        const allowed = plain.length >= 7 ? 2 : 1;
        const matches = MENU_WORDS
            .map(known => ({ known, distance: lettersApart(plain, plainArabic(known)) }))
            .filter(({ known, distance }) => distance <= allowed && known.length >= 4)
            .sort((a, b) => a.distance - b.distance);
        const clear = matches.length === 1 || (matches.length > 1 && matches[0].distance < matches[1].distance);
        return clear ? matches[0].known : word; // With two equally good matches, leave it alone
    });
}

// How many letters must change to turn one word into the other
function lettersApart(from, to) {
    let previous = Array.from({ length: to.length + 1 }, (_, i) => i);
    for (let i = 1; i <= from.length; i++) {
        const current = [i];
        for (let j = 1; j <= to.length; j++) {
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1));
        }
        previous = current;
    }
    return previous[to.length];
}

// How far the items are from what the receipt says. Without a total, more items is better
function distanceFromTotal({ items, subtotal, total, ...reading }) {
    const sum = sumPrices(items);
    if (items.length > 0 && subtotal) return Math.abs(subtotal - sum);
    if (items.length > 0 && total) return Math.abs(total - sum - addedFees(reading));
    return 1e9 - items.length;
}

// Everything between the items and the total
const addedFees = ({ service, tax, discount, delivery, tip }) =>
    (service || 0) + (tax || 0) - (discount || 0) + (delivery || 0) + (tip || 0);

// A smudge can look like a discount, a delivery fee or a tip. Drop them if the total adds up without them
function checkExtras(reading) {
    const plain = { ...reading, discount: null, delivery: null, tip: null };
    const isOff = each => Math.abs(reading.total - sumPrices(reading.items) - addedFees(each)) > 1;
    return reading.total && isOff(reading) && !isOff(plain) ? plain : reading;
}

// Within 3% of the total, trying again rarely helps and takes long on a phone
const isClose = reading => distanceFromTotal(reading) <= Math.max(1, (reading.subtotal || reading.total || 0) * 0.03);

// Keep only the paper: find the biggest bright shape and paint over the table around it
function cropToPaper(source) {
    const width = 120;
    const height = Math.max(1, Math.round(source.height / source.width * width));
    const cell = source.width / width;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    const grey = Array.from({ length: width * height }, (_, i) => (
        Math.round(data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114)
    ));
    // A screenshot has large areas of exactly one colour, and no table around it to leave out
    const counts = countLevels(grey);
    const common = counts.indexOf(Math.max(...counts));
    if (counts[common] > grey.length * 0.2) return common < 100 ? invertColours(source) : source;
    const limit = splitLevel(grey);

    // The biggest connected bright area
    const seen = new Uint8Array(grey.length);
    let paper = [];
    for (let start = 0; start < grey.length; start++) {
        if (seen[start] || grey[start] <= limit) continue;
        const area = [start];
        seen[start] = 1;
        for (let next = 0; next < area.length; next++) {
            const place = area[next];
            const x = place % width;
            const sides = [place - width, place + width, x > 0 ? place - 1 : -1, x < width - 1 ? place + 1 : -1];
            for (const side of sides) {
                if (side >= 0 && side < grey.length && !seen[side] && grey[side] > limit) {
                    seen[side] = 1;
                    area.push(side);
                }
            }
        }
        if (area.length > paper.length) paper = area;
    }
    if (paper.length < grey.length * 0.12 || paper.length > grey.length * 0.95) return source;

    // Its left and right edge on every row. Dark print inside the paper stays, because only the edges count
    const rows = new Map();
    for (const place of paper) {
        const y = Math.floor(place / width);
        const x = place % width;
        const edge = rows.get(y) || { left: x, right: x };
        rows.set(y, { left: Math.min(edge.left, x), right: Math.max(edge.right, x) });
    }
    const widest = Math.max(...[...rows.values()].map(({ left, right }) => right - left));
    const edges = [...rows].filter(([, { left, right }]) => right - left > widest * 0.5).sort(([a], [b]) => a - b);
    const minX = Math.min(...edges.map(([, { left }]) => left));
    const maxX = Math.max(...edges.map(([, { right }]) => right)) + 1;
    const minY = edges[0][0];
    const maxY = edges[edges.length - 1][0] + 1;

    const result = document.createElement('canvas');
    result.width = Math.round((maxX - minX) * cell);
    result.height = Math.round((maxY - minY) * cell);
    const paint = result.getContext('2d');
    const tone = Math.round(paper.reduce((sum, place) => sum + grey[place], 0) / paper.length);
    paint.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
    paint.fillRect(0, 0, result.width, result.height);
    paint.translate(-minX * cell, -minY * cell);
    paint.beginPath();
    edges.forEach(([y, { left }]) => paint.lineTo((left + 1) * cell, (y + 0.5) * cell));
    [...edges].reverse().forEach(([y, { right }]) => paint.lineTo(right * cell, (y + 0.5) * cell));
    paint.clip();
    paint.drawImage(source, 0, 0);
    return result;
}

// A screenshot in dark mode is easier to read as black on white
function invertColours(source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext('2d');
    context.drawImage(source, 0, 0);
    context.globalCompositeOperation = 'difference';
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

// How many pixels have each grey level
function countLevels(values) {
    const counts = new Array(256).fill(0);
    values.forEach(value => { counts[value]++; });
    return counts;
}

// The grey level that best separates dark from bright (Otsu's method)
function splitLevel(values) {
    const counts = countLevels(values);
    const total = values.length;
    const sum = counts.reduce((all, count, level) => all + count * level, 0);
    let best = { level: 127, score: 0 };
    let darkCount = 0;
    let darkSum = 0;
    counts.forEach((count, level) => {
        darkCount += count;
        darkSum += count * level;
        if (darkCount === 0 || darkCount === total) return;
        const gap = darkSum / darkCount - (sum - darkSum) / (total - darkCount);
        const score = darkCount * (total - darkCount) * gap * gap;
        if (score > best.score) best = { level, score };
    });
    return best.level;
}

// Enlarge small print, even out shadows, then push the paper to white and the ink to black
function sharpenForReading(photo, printWidth) {
    const source = cropToPaper(photo); // Before anything else, so the table can't be read as text
    const scale = Math.max(1, Math.min(3, printWidth / Math.min(source.width, source.height)));
    const width = Math.round(source.width * scale);
    const height = Math.round(source.height * scale);
    const draw = (image, w, h) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, w, h);
        return { canvas, context };
    };
    const { canvas, context } = draw(source, width, height);
    const image = context.getImageData(0, 0, width, height);
    const pixels = image.data;

    // A tiny copy scaled back up is the light on the paper, without the text
    let small = source;
    for (let w = source.width, h = source.height; w > 40 && h > 40;) {
        w = Math.round(w / 2);
        h = Math.round(h / 2);
        small = draw(small, w, h).canvas;
    }
    const light = draw(small, width, height).context.getImageData(0, 0, width, height).data;

    const grey = (data, i) => data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    const counts = new Array(256).fill(0);
    for (let i = 0; i < pixels.length; i += 4) {
        const value = Math.min(255, Math.round(grey(pixels, i) / (grey(light, i) + 1) * 200));
        pixels[i] = value;
        counts[value]++;
    }
    const level = share => {
        let left = share * pixels.length / 4;
        return counts.findIndex(count => (left -= count) <= 0);
    };
    const dark = level(0.01);
    const bright = Math.max(level(0.4), dark + 1);
    for (let i = 0; i < pixels.length; i += 4) {
        const value = Math.max(0, Math.min(255, (pixels[i] - dark) * 255 / (bright - dark)));
        pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
    }
    context.putImageData(image, 0, 0);
    return canvas;
}

// Table borders confuse the reader, so erase long thin marks and anything as big as a box
function removeLines(canvas) {
    const { width, height } = canvas;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const image = context.getImageData(0, 0, width, height);
    const pixels = image.data;
    const isInk = place => pixels[place * 4] <= 150;
    const seen = new Uint8Array(width * height);
    const mark = new Int32Array(width * height); // Every place in the mark being followed

    for (let start = 0; start < width * height; start++) {
        if (seen[start] || !isInk(start)) continue;
        let size = 1;
        let [left, right, top, bottom] = [width, 0, height, 0];
        mark[0] = start;
        seen[start] = 1;
        for (let next = 0; next < size; next++) {
            const x = mark[next] % width;
            const y = Math.floor(mark[next] / width);
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
            for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
                for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
                    const place = ny * width + nx;
                    if (!seen[place] && isInk(place)) {
                        seen[place] = 1;
                        mark[size++] = place;
                    }
                }
            }
        }
        const wide = right - left + 1;
        const tall = bottom - top + 1;
        const isLine = (wide > 40 && tall < 14 && tall < wide * 0.12) || (tall > 60 && wide < tall * 0.2);
        if (!isLine && wide <= width * 0.18 && tall <= height * 0.035) continue;
        for (let i = 0; i < size; i++) {
            const x = mark[i] % width;
            const y = Math.floor(mark[i] / width);
            for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
                for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
                    pixels.fill(255, (ny * width + nx) * 4, (ny * width + nx) * 4 + 3);
                }
            }
        }
    }
    context.putImageData(image, 0, 0);
    return canvas;
}

const RECEIPT_WORDS = {
    service: /service|\bserv\b|خدم[ةه]/i,
    tax: /\btax\b|\bvat\b|v\.a\.t|ضريب[ةه]|القيم[ةه] المضاف[ةه]/i,
    subtotal: /sub\s*-?\s*total|\bnet sa|before discount|المجموع الفرع|[اإ]جمالي فرعي|[قف]يم[ةه] ال[اأ]صناف|قبل الخصم/i,
    total: /\btotal|amount due|\bnet\b|ال[اإ]جم|[اإ]جمال[يى]|المجموع|الصافي|المطلوب/i,
    ignore: /\b(?:cash|change|visa|master ?card|card|tel|phone|mobile?|date|time|table|check|order|invoice|receipt|cashier|guests?|qty|discount)\b|نقد[يا]|الباقي|المدف|المتبق|الخصم|تليفون|هاتف|تاريخ|التاري|الوقت|طاول[ةه]|ترابيز[ةه]|فاتور[ةه]|رقم|كاشير|السعر|الكمي[ةه]|القيم[ةه]|عدد ال[اأ]صناف|المستخدم|العميل|العنوان/i,
};

// The name of a discount, a delivery fee or a tip, on a line or among the items
function extraKind(text) {
    // "Total after discount" is a total, so skip what follows a word like that
    const words = text.replace(/[^\p{L}\s]+/gu, ' ')
        .replace(/(^|\s)(?:after|before|with|incl\w*|بعد|قبل|شامل|مع)\s+(?:رسوم\s+)?\S+/giu, ' ')
        .trim();
    if (/delivery|توصيل|دليفري|ديليفري/i.test(words)) return 'delivery';
    if (/discount|voucher|خصم|كوبون/i.test(words)) return 'discount';
    if (/^(?:(?:driver|rider|courier)\s+)?tips?(?:\s+(?:egp|le))?$|gratuity|بقشيش|[اإ]كرامي[ةه]/i.test(words)) return 'tip';
    return '';
}

function normalizeLine(text) {
    return text
        .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
        .replace(/(\d)[٫,](\d{2})(?!\d)/g, '$1.$2')
        .replace(/(\d)[٬,](\d{3})(?!\d)/g, '$1$2')
        .replace(/(^|\s)(?:1\/1?4|114)(?=[\u0621-\u064a])|(^|\s)1\/14(?=\s)/g, ' 1/4 ') // "¼" portions
        .replace(/\s+/g, ' ')
        .trim();
}

// The heading of the item table, such as "Qty Item Price"
const TABLE_HEADING = /\bitem\b|\bdescription\b|[اإ]س\S* الص|الصنف|البيان/i;

const letterCount = text => (text.match(/\p{L}/gu) || []).length;

// The item name, and the quantity when it's printed next to it
function readName(line) {
    const amount = /\d+[.:]\d{2,3}|\d{3,}/;
    const start = line.search(amount);
    const before = start < 0 ? line : line.slice(0, start);
    const tidy = part => part
        .replace(/(\s|^)لا(?=\s|$)/g, '$1x') // The × sign is often read as this Arabic word
        .replace(/(^|\s)(?:egp|le|l\.e\.?|ج\.?\s?م\.?)(?=\s|$)/giu, ' ')
        .trim();
    const whole = tidy(line.replace(new RegExp(amount.source, 'g'), ' '));
    const text = tidy(letterCount(before.replace(/(^|\s)\S?\d*[xX×]|لا(?=\s|$)/g, ' ')) >= 3 ? before : whole);
    // "2 x Tea", "Tea x 2" (how a right-to-left line comes out), "2 Tea" or "Tea 2"
    const quantity = [
        [whole, /^\W?(\d{1,2})\s*[xX×*]\s/],
        [whole, /\s(?:[xX×*]|ا|ل)\s*(\d{1,2})$/],
        [whole, /\s(\d{1,2})\s*[xX×*]$/],
        [text, /^(\d{1,2})\s+(?=[^\d\s])/],
        [text, /\p{L}\s+(\d{1,2})$/u],
    ].map(([part, pattern]) => part.match(pattern)).find(Boolean);
    const name = text
        .replace(/^\W?\d{1,2}\s*[xX×*]?\s+|\s+(?:[xX×*]|ا|ل)?\s*\d{1,2}\s*[xX×*]?$/g, ' ')
        .replace(/[|_~=<>{}()[\]\\*"“”]+/g, ' ')
        .trim()
        .split(/\s+/);
    // Leave out stray marks at both ends
    while (name.length > 1 && letterCount(name[name.length - 1]) < 2) name.pop();
    const isStray = word => (letterCount(word) === 0 && !/^\d\/\d$/.test(word)) ||
        /^\S?[xX×]$/.test(word) || /^[\u0621-\u064a]$/.test(word);
    while (name.length > 1 && isStray(name[0])) name.shift();
    return {
        name: name.join(' ').replace(/^[\s.,:;/\-–—]+|[\s.,:;/\-–—]+$/g, ''),
        quantity: quantity ? Math.max(1, Number(quantity[1])) : 1,
    };
}

// Every price a line could hold, the likeliest first. "500" may be 5.00 with a lost point
function possiblePrices(line, hasDecimals) {
    const withoutPercent = line.replace(/\d+(?:\.\d+)?\s?%/g, ' ');
    if (!hasDecimals) {
        const whole = (withoutPercent.match(/\d+(?:\.\d)?(?=\D*$)/) || []).map(Number);
        return whole.filter(value => value > 0);
    }
    const tokens = withoutPercent.match(/\d+(?:[.:]\d+)?/g) || [];
    const clear = tokens.filter(token => /^\d+\.\d{2}$/.test(token)).map(Number).filter(value => value > 0);
    const repaired = tokens
        .filter(token => /^\d+:\d{2}$/.test(token) || /^\d{1,4}(?:[05]0|[27]5)$/.test(token))
        .map(token => (token.includes(':') ? Number(token.replace(':', '.')) : Number(token) / 100))
        .filter(value => value > 0);
    const hasCount = /(^|\s)\S?\d*[xX×](\s|$)|(^|\s)لا(\s|$)/.test(line) || /\s(?:ا|ل)\s*\d{1,2}$/.test(line);
    const unlikely = tokens.filter(token => hasCount && /^\d{3,5}$/.test(token)).map(token => Number(token) / 100)
        .filter(value => value > 0);
    const times = value => repaired.filter(each => each === value).length;
    clear.sort((a, b) => b - a); // The line total is never below the unit price
    repaired.sort((a, b) => times(b) - times(a) || a - b);
    return [...new Set([...clear, ...repaired, ...unlikely])].slice(0, 6);
}

function parseReceiptText(text) {
    return parseReceiptLines(text.split('\n').map((line, index) => ({ text: line, middle: index, height: 1 })));
}

function parseReceiptLines(rows) {
    const lines = rows.map(row => ({ ...row, text: normalizeLine(row.text) }));
    const result = {
        lines, items: [], subtotal: null, service: null, tax: null, discount: null, delivery: null, tip: null, total: null, feeRows: {},
    };
    result.guessed = new Set(); // Amounts worked out from the others, not read
    const hasDecimals = lines.some(({ text }) => /\d\.\d{2}(?!\d)/.test(text));

    // Items sit between the table heading, if there is one, and the first total
    const heading = lines.findIndex(({ text }) => TABLE_HEADING.test(text) && !/\d\.\d{2}/.test(text));
    const feesSeen = new Set();
    let itemsEnded = false;
    result.itemsFrom = heading < 0 ? -Infinity : lines[heading].middle;
    result.itemsTo = Infinity;
    const endItems = middle => {
        if (!itemsEnded) result.itemsTo = middle;
        itemsEnded = true;
    };

    for (const [index, { text, middle, height }] of lines.entries()) {
        const isFee = RECEIPT_WORDS.service.test(text) || RECEIPT_WORDS.tax.test(text);
        if (/\d[/-]\d+[/-]\d|\d{7,}/.test(text) || (!hasDecimals && /\d:\d/.test(text))) continue; // Dates, times, phones
        const prices = possiblePrices(text, hasDecimals);
        const extra = extraKind(text);
        if (extra) {
            if (prices.length > 0) result[extra] = prices[0];
            else if (hasDecimals && /\d/.test(text) && !/0\.00/.test(text)) feesSeen.add(extra); // Its amount wasn't clear
            continue;
        }
        if (isFee) {
            const fee = RECEIPT_WORDS.service.test(text) ? 'service' : 'tax';
            feesSeen.add(fee);
            result.feeRows[fee] = { middle, height };
        }
        const isFree = prices.length === 0 && /(^|\s)0\.00(\s|$)/.test(text);
        if (prices.length === 0 && !isFree) continue;

        if (RECEIPT_WORDS.subtotal.test(text)) {
            result.subtotal = prices[0] || null;
            result.feeRows.subtotal = { middle, height };
            endItems(middle);
            continue;
        }
        if (isFee) {
            result[RECEIPT_WORDS.service.test(text) ? 'service' : 'tax'] = prices[0] || null;
            continue;
        }
        if (RECEIPT_WORDS.total.test(text)) {
            result.total = Math.max(result.total || 0, prices[0] || 0) || null;
            if (result.items.length > 0) endItems(middle);
            continue;
        }
        if (itemsEnded || index < heading || RECEIPT_WORDS.ignore.test(text)) continue;

        const { name, quantity, score } = readBestName(lines[index]);
        if (letterCount(name) < 2) continue;
        if (isFree) {
            // Such as the choice that comes with a meal
            const inTable = heading >= 0 || result.items.length > 0;
            if (inTable && score > 0) result.items.push({ name, score, price: 0, free: true, quantity, prices: [0], middle, height, text });
            continue;
        }
        // The clearest price on the line may be the price of one unit
        if (quantity > 1) prices.splice(1, 0, roundMoney(prices[0] * quantity));
        result.items.push({ name, score, price: prices[0], quantity, prices, middle, height, text });
    }

    // Work out one missing amount from the others
    if (result.total && result.subtotal) {
        const missing = roundMoney(result.total - result.subtotal - addedFees(result));
        const usualTax = (result.subtotal + (result.service || 0)) * 0.14;
        if (Math.abs(missing - usualTax) < 1) feesSeen.add('tax');
        const missingFees = [...feesSeen].filter(fee => !result[fee] && (fee === 'discount') === (missing < 0));
        if (missingFees.length === 1 && missing !== 0 && Math.abs(missing) < result.subtotal * 0.3) {
            result[missingFees[0]] = Math.abs(missing);
            result.guessed.add(missingFees[0]);
        }
    }
    if (!result.total && result.subtotal && (result.service || result.tax)) {
        result.total = roundMoney(result.subtotal + addedFees(result));
        result.guessed.add('total');
    }
    matchPricesToTotal(result);
    result.items.forEach(item => { item.quantity = checkQuantity(item); });
    return result;
}

// Tables print the quantity as "10.000". Believe it only if quantity × unit price gives the line total
function checkQuantity({ text, price, prices, quantity }) {
    const printed = (text.match(/\d+[.,]?000(?!\d)/g) || [])
        .filter(token => Number(token) / 100 !== price) // "6000" on a 60.00 line is the price again
        .map(token => parseInt(token.replace(/[.,]?000$/, ''), 10));
    const fits = printed.find(count => count > 1 && count <= 50 && prices.some(unit => Math.abs(unit * count - price) < 0.01));
    return fits || quantity;
}

// Prices on this line that were read in full, such as "60.00", or that equal unit price × quantity
function trustedPrices({ text, prices, quantity }) {
    const clear = (text.match(/\d+\.\d{2}(?!\d)/g) || []).map(Number);
    return prices.filter(price => clear.includes(price) ||
        (quantity > 1 && clear.some(unit => Math.abs(unit * quantity - price) <= quantity * 0.01 + 0.001)));
}

// When a line holds several numbers, choose the ones that add up to the printed total. This may change one
// line, and only to a price that was read in full. Anything looser finds a mix that adds up by chance, and
// then wrong prices look right
function matchPricesToTotal(result) {
    const mostChanges = 1;
    const target = result.subtotal || (result.total ? result.total - addedFees(result) : 0);
    const goal = Math.round(target * 100);
    if (goal <= 0 || result.items.length === 0) return;

    let sums = new Map([[0, { cost: 0, picks: [] }]]);
    for (const item of result.items) {
        const prices = [...new Set([item.prices[0], ...trustedPrices(item)])];
        const next = new Map();
        for (const [sum, { cost, picks }] of sums) {
            prices.forEach((price, position) => {
                const total = sum + Math.round(price * 100);
                const newCost = cost + (position === 0 ? 0 : 1);
                if (total > goal + result.items.length || newCost > mostChanges) return;
                const known = next.get(total);
                if (!known || known.cost > newCost) next.set(total, { cost: newCost, picks: [...picks, price] });
            });
        }
        if (next.size === 0 || next.size > 20000) return;
        sums = next;
    }
    // Restaurants round each line, so the printed total can be a few piastres off
    const [match] = [...sums]
        .filter(([sum]) => goal - sum <= result.items.length)
        .sort(([sumA, a], [sumB, b]) => a.cost - b.cost || sumB - sumA);
    if (match) result.items.forEach((item, index) => { item.price = match[1].picks[index]; });
}

// ---- Sharing out the items ----

function sumPrices(items) {
    return roundMoney(items.reduce((sum, item) => sum + (item.price || 0), 0));
}

// Divide an amount so the parts always add up. `offset` moves who gets the odd piastres
function divideMoney(amount, parts, offset = 0) {
    const piastres = Math.round(amount * 100);
    const base = Math.floor(piastres / parts);
    const extra = piastres % parts;
    return Array.from({ length: parts }, (_, i) => (base + ((i + offset) % parts < extra ? 1 : 0)) / 100);
}

function shareOut() {
    const people = receipt.guests.map(guest => ({ ...guest, who: guest, items: [], amount: 0 }));
    const unassigned = [];
    receipt.items.forEach((item, index) => {
        const sharers = people.filter(person => item.guests.has(person.id));
        if (sharers.length === 0) {
            if (item.price > 0) unassigned.push(item);
            return;
        }
        divideMoney(item.price, sharers.length, index).forEach((part, i) => {
            sharers[i].items.push({ name: item.name, parts: sharers.length, price: part });
            sharers[i].amount = roundMoney(sharers[i].amount + part);
        });
    });
    return { people, unassigned };
}

// What is paid besides the printed total. A tip usually is, and the delivery fee can be, when the driver takes it
function paidOnTop(bill) {
    const { total, printed } = receipt;
    const tip = printed.tip ? 0 : bill.tip;
    const withDelivery = tip + bill.delivery;
    const distance = onTop => Math.abs(total + onTop - bill.total);
    return !printed.delivery && distance(withDelivery) < distance(tip) ? withDelivery : tip;
}

// The bill as printed, when the items agree with it. Restaurants round every line, so the sums can be a few
// piastres off, and what the table pays is the printed total
function printedBill(bill) {
    const { total, printed } = receipt;
    const isNear = (a, b) => Math.abs(a - b) <= 1;
    if (!total || !isNear(total + paidOnTop(bill), bill.total)) return null;
    // Some receipts print the subtotal after the discount, or with the delivery fee in it
    const isSubtotal = [0, -bill.discount, bill.delivery, bill.delivery - bill.discount]
        .some(change => isNear(printed.subtotal, bill.subtotal + change));
    if (printed.subtotal && !isSubtotal) return null;

    const asPrinted = kind => (printed[kind] && isNear(printed[kind], bill[kind]) ? printed[kind] : bill[kind]);
    const shown = {
        ...bill,
        subtotal: asPrinted('subtotal'),
        service: asPrinted('service'),
        tax: asPrinted('tax'),
        total: roundMoney(total + paidOnTop(bill)),
    };
    return { ...shown, rounding: roundMoney(shown.total - shown.subtotal - addedFees(shown)) };
}

// The percentages were worked out from the items and the discount. After correcting one of those, work them out
// again, if the printed amounts now explain the printed total
function fitPercents() {
    const { total, printed } = receipt;
    const subtotal = sumPrices(receipt.items);
    const bill = { ...getExtras(subtotal), service: printed.service, tax: printed.tax };
    bill.total = subtotal + addedFees(bill);
    if (total && Math.abs(total + paidOnTop(bill) - bill.total) <= 1) setPercents(printed, subtotal - bill.discount, true);
}

// What each person pays. Once every item is shared out, it adds up to the printed total exactly
function billByPerson() {
    const { people, unassigned } = shareOut();
    const eaters = people.filter(person => person.items.length > 0);
    const { bills, totals } = splitBill(eaters.map(person => person.amount), sumPrices(receipt.items));
    const printed = unassigned.length === 0 ? printedBill(totals) : null;
    // A few piastres of rounding, by how much each one pays
    const roundings = spreadMoney(printed ? roundMoney(printed.total - totals.total) : 0, bills.map(bill => bill.total));
    bills.forEach((bill, index) => {
        bill.rounding = roundings[index];
        bill.total = roundMoney(bill.total + roundings[index]);
    });
    return { eaters, bills, unassigned, totals: printed || totals };
}

function receiptTotal() {
    const { eaters, unassigned, totals } = billByPerson();
    if (eaters.length > 0 && unassigned.length === 0) return totals.total;
    const bill = calculateBill(sumPrices(receipt.items));
    return (printedBill(bill) || bill).total;
}

// Turn "3 × Cola" into three separate items, so different people can have one each
function splitIntoUnits(index) {
    const item = receipt.items[index];
    const units = divideMoney(item.price, item.quantity).map(price => ({
        name: item.name, price, unit: price, quantity: 1, guests: new Set(item.guests),
    }));
    receipt.items.splice(index, 1, ...units);
}

// ---- Drawing the screen ----

function renderReceipt() {
    saveSoon();
    if (shownMode !== 'receipt') return; // A photo can finish reading after switching to another mode
    const step = receipt.status ? 'scan' : receipt.step; // Reading again keeps the items, in case it's cancelled
    $('scanStep').hidden = step !== 'scan';
    $('reviewStep').hidden = step !== 'review';
    $('assignStep').hidden = step !== 'assign';

    if (step === 'scan') renderScan();
    if (step === 'review') renderReview();
    if (step === 'assign') renderAssign();
    renderGroups();
    renderReceiptResults(step);
}

function renderScan() {
    const busy = receipt.status !== null;
    $('scanButtons').hidden = busy;
    $('scanStatus').hidden = !busy;
    if (busy) $('scanStatusText').textContent = t(receipt.status.key, receipt.status.value);
    $('scanPrivacy').textContent = t(RECEIPT_READER_URLS.length > 0 ? 'privacyOnline' : 'privacyDevice');
    $('scanError').hidden = !receipt.error;
    $('scanError').textContent = receipt.error ? t(receipt.error) : '';
}

function renderReview() {
    $('onlineProblem').hidden = !receipt.readOnDevice || !receipt.onlineProblem;
    $('tryOnlineBtn').hidden = !lastFile; // The photo itself isn't kept after closing the app
    $('onlineProblemText').textContent = receipt.onlineProblem ?
        t(receipt.onlineProblem) + (receipt.onlineDetail ? ` (${receipt.onlineDetail})` : '') : '';
    $('reviewNote').hidden = !receipt.readOnDevice;
    $('reviewNote').textContent = t(receipt.items.some(item => item.unsure) ? 'checkMarked' : 'checkCarefully');
    const inputValue = amount => (amount === null ? '' : amount.toFixed(2));
    $('reviewItems').innerHTML = receipt.items.map((item, index) => {
        const name = item.name || t('itemName');
        const label = key => escapeAttribute(`${t(key)}: ${name}`);
        return `
            <li class="review-item ${item.unsure ? 'is-unsure' : ''}">
                <button class="button-minus" type="button" data-remove-item="${index}" aria-label="${escapeAttribute(t('removeNamed', name))}"></button>
                <textarea class="name-input" rows="1" dir="auto" data-item-name="${index}" placeholder="${escapeAttribute(t('itemName'))}" aria-label="${escapeAttribute(t('itemName'))}">${escapeHtml(item.name)}</textarea>
                <input type="number" inputmode="decimal" step="0.01" min="0" data-item-unit="${index}" value="${inputValue(item.unit)}" placeholder="0.00" aria-label="${label('unitPrice')}">
                <input type="number" inputmode="numeric" step="1" min="1" max="99" data-item-quantity="${index}" value="${item.quantity}" aria-label="${label('quantity')}">
                <input class="line-total" type="number" inputmode="decimal" step="0.01" min="0" data-item-price="${index}" value="${inputValue(item.price)}" placeholder="0.00" aria-label="${label('lineTotal')}">
            </li>
        `;
    }).join('');
    fitNames();
    renderReviewTotals();
}

// One line each; only a name too long for the screen takes a second one
function fitNames() {
    $('reviewItems').querySelectorAll('.name-input').forEach(field => {
        field.style.height = 'auto';
        field.style.height = `${field.scrollHeight}px`;
    });
}

function renderReviewTotals() {
    const bill = calculateBill(sumPrices(receipt.items));
    const expected = roundMoney(bill.total - paidOnTop(bill)); // What the receipt should say
    const difference = receipt.total ? roundMoney(Math.abs(receipt.total - expected)) : 0;
    const printed = printedBill(bill);
    $('reviewTotals').innerHTML = printed ? billRows(printed) :
        row(t('itemsTotal'), bill.subtotal) + row(t('withFees'), receipt.total ? expected : bill.total) +
        (receipt.total ? row(t('receiptTotal'), receipt.total) : '');

    // Restaurants often round the total, so up to 1 EGP is fine
    $('reviewMatch').hidden = !receipt.total;
    const unsure = receipt.items.some(item => item.unsure);
    $('reviewMatch').classList.toggle('is-warning', difference > 1 || unsure);
    $('reviewMatch').textContent = difference > 1 ? t('totalDiffers', formatMoney(difference)) :
        t(unsure ? 'totalUnsure' : 'totalMatches');
}

function renderAssign() {
    $('guestList').hidden = receipt.guests.length === 0;
    $('guestList').innerHTML = receipt.guests.map(guest => `
        <li class="guest"><bdi>${escapeHtml(guest.name)}</bdi>
            <button type="button" data-remove-guest="${guest.id}" aria-label="${escapeAttribute(t('removeNamed', guest.name))}">×</button>
        </li>
    `).join('');

    $('assignItems').hidden = receipt.guests.length === 0;
    $('assignList').innerHTML = receipt.items.map((item, index) => {
        const count = item.guests.size;
        const each = count > 1 ? t('eachShare', formatMoney(Math.floor(item.price * 100 / count + 1e-6) / 100)) : '';
        return `
            <li class="card assign-item ${count === 0 ? 'is-open' : ''}">
                <div class="assign-top">
                    <h3 dir="auto">${escapeHtml(item.name)}</h3>
                    ${item.quantity > 1 ? `<span class="unit-note">${item.quantity} × ${item.unit.toFixed(2)}</span>` : ''}
                    <p class="amount">${formatMoney(item.price)}</p>
                </div>
                <div class="chips" role="group" aria-label="${escapeAttribute(item.name)}">
                    ${receipt.guests.map(guest => `<button class="chip" type="button" dir="auto" data-toggle-guest="${guest.id}" data-item="${index}" aria-pressed="${item.guests.has(guest.id)}">${escapeHtml(guest.name)}</button>`).join('')}
                    ${receipt.guests.length > 1 ? `<button class="chip chip-all" type="button" data-toggle-all="${index}" aria-pressed="${count === receipt.guests.length}">${t('everyone')}</button>` : ''}
                </div>
                ${each || item.quantity > 1 ? `
                    <div class="assign-foot">
                        <span>${each}</span>
                        ${item.quantity > 1 ? `<button class="link-button" type="button" data-split-item="${index}">${t('splitUnits', item.quantity)}</button>` : ''}
                    </div>
                ` : ''}
            </li>
        `;
    }).join('');
}

function renderReceiptResults(step) {
    const { eaters, bills, unassigned, totals } = billByPerson();
    const ready = step === 'assign' && eaters.length > 0;
    $('receiptResults').hidden = !ready;
    $('newBillBox').hidden = !ready;
    $('emptyState').hidden = ready;
    $('emptyState').textContent = t({ scan: 'emptyScan', review: 'emptyReview', assign: 'emptyAssign' }[step]);
    if (!ready) {
        renderShare();
        return;
    }

    const names = receipt.guests.map(guest => guest.name);
    checkPayer(names);
    const shares = eaters.map((person, index) => ({
        name: person.name,
        total: bills[index].total,
        lines: [
            ...person.items.map(item => [item.parts > 1 ? `${item.name} (1/${item.parts})` : item.name, item.price]),
            ...billParts(bills[index]),
        ],
        who: person.who,
    }));

    $('receiptPeople').innerHTML = eaters.map((person, index) => {
        const bill = bills[index];
        return `
            <article class="card person">
                <div class="person-top">
                    <h3 dir="auto">${escapeHtml(person.name)}</h3>
                    <p class="amount">${formatMoney(bill.total)}</p>
                </div>
                <dl>
                    ${person.items.map(item => row(`<bdi>${escapeHtml(item.name)}</bdi>${item.parts > 1 ? ` <bdi>(1/${item.parts})</bdi>` : ''}`, item.price)).join('')}
                    ${person.items.length > 1 ? row(t('subtotal'), bill.subtotal, 'strong') : ''}
                    ${partRows(bill)}
                </dl>
                <div class="person-actions has-1">${sendButton(shares[index])}</div>
            </article>
        `;
    }).join('');
    $('receiptSummary').innerHTML = billRows(totals);
    $('assignStatus').classList.toggle('is-warning', unassigned.length > 0);
    $('assignStatus').textContent = unassigned.length > 0 ?
        t('unassigned', unassigned.length, formatMoney(sumPrices(unassigned))) : t('allAssigned');
    // Until every item is shared out, the amounts aren't final
    if (unassigned.length > 0) renderShare('', names);
    else renderShare(billMessage(shares, totals.total), names, shares);
}

// ---- What the buttons do ----

function goToStep(step) {
    receipt.step = step;
    receipt.error = '';
    renderReceipt();
    $('receiptForm').scrollIntoView({ block: 'start' });
}

function addReceiptRow() {
    receipt.items.push({ name: '', unit: null, price: null, quantity: 1, guests: new Set() });
}

// Price, quantity and total follow each other: changing the price or the quantity works out the total,
// and changing the total works out the price
function editAmounts(input) {
    const { itemUnit, itemQuantity, itemPrice } = input.dataset;
    const index = itemUnit ?? itemQuantity ?? itemPrice;
    const item = receipt.items[index];
    markChecked(input, item);
    const typed = parseFloat(input.value);
    const amount = typed >= 0 ? roundMoney(typed) : null;

    if (itemPrice !== undefined) {
        item.price = amount;
        item.unit = amount === null ? null : roundMoney(amount / item.quantity);
        showAmount('unit', index, item.unit);
    } else {
        if (itemUnit !== undefined) item.unit = amount;
        else item.quantity = Math.min(99, Math.max(1, Math.round(typed) || 1));
        item.price = item.unit === null ? null : roundMoney(item.unit * item.quantity);
        showAmount('price', index, item.price);
    }
    fitPercents();
    renderReviewTotals();
}

// Once someone edits an item, it no longer needs a mark
function markChecked(input, item) {
    item.unsure = false;
    input.closest('.review-item').classList.remove('is-unsure');
}

function showAmount(field, index, amount) {
    $('reviewItems').querySelector(`[data-item-${field}="${index}"]`).value = amount === null ? '' : amount.toFixed(2);
}

function finishReview() {
    const ready = receipt.items.length > 0 && receipt.items.every(item => item.name.trim() && item.price !== null);
    $('reviewError').hidden = ready;
    $('reviewError').textContent = ready ? '' : t('reviewError');
    if (ready) goToStep('assign');
}

function addGuest() {
    const name = $('guestName').value.trim();
    const taken = receipt.guests.some(guest => guest.name.toLowerCase() === name.toLowerCase());
    setError('guestName', 'guestError', !name ? 'nameError' : taken ? 'duplicateGuest' : '');
    if (!name || taken) return;
    receipt.guests.push({ id: nextGuestId++, name });
    $('guestName').value = '';
    $('guestName').focus();
    renderReceipt();
}

function setUpReceipt() {
    ['cameraInput', 'photoInput'].forEach(id => $(id).addEventListener('change', event => {
        readPhoto(event.target.files[0]);
        event.target.value = ''; // So the same photo can be chosen again
    }));
    $('cameraBtn').addEventListener('click', () => $('cameraInput').click());
    $('photoBtn').addEventListener('click', () => $('photoInput').click());
    $('typeItemsBtn').addEventListener('click', () => {
        receipt = { ...emptyReceipt(), guests: receipt.guests };
        addReceiptRow();
        goToStep('review');
    });
    $('tryOnlineBtn').addEventListener('click', () => {
        readPhoto(lastFile);
        $('receiptForm').scrollIntoView({ block: 'start' });
    });
    $('cancelScanBtn').addEventListener('click', () => {
        readingJob++;
        receipt.status = null;
        renderReceipt();
    });

    $('reviewItems').addEventListener('input', event => {
        const { itemName } = event.target.dataset;
        if (itemName !== undefined) {
            receipt.items[itemName].name = event.target.value.replace(/\n/g, ' ');
            markChecked(event.target, receipt.items[itemName]);
            renderReviewTotals();
            fitNames();
        } else {
            editAmounts(event.target);
        }
    });
    $('reviewItems').addEventListener('keydown', event => {
        if (event.key === 'Enter' && event.target.dataset.itemName !== undefined) event.preventDefault();
    });
    window.addEventListener('resize', fitNames);
    // When leaving the quantity, show the one in use
    $('reviewItems').addEventListener('change', event => {
        const { itemQuantity } = event.target.dataset;
        if (itemQuantity !== undefined) event.target.value = receipt.items[itemQuantity].quantity;
    });
    $('reviewItems').addEventListener('click', event => {
        const button = event.target.closest('[data-remove-item]');
        if (!button) return;
        receipt.items.splice(button.dataset.removeItem, 1);
        fitPercents();
        renderReceipt();
    });
    $('addRowBtn').addEventListener('click', () => {
        addReceiptRow();
        renderReceipt();
        $('reviewItems').lastElementChild.querySelector('.name-input').focus();
    });
    $('chooseWhoBtn').addEventListener('click', finishReview);
    $('addGuestBtn').addEventListener('click', addGuest);
    $('guestName').addEventListener('keydown', event => { if (event.key === 'Enter') addGuest(); });
    $('editItemsBtn').addEventListener('click', () => goToStep('review'));

    $('assignStep').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        const { removeGuest, toggleGuest, toggleAll, splitItem, item } = button.dataset;
        let focusAgain = '';
        if (removeGuest !== undefined) {
            const id = Number(removeGuest);
            receipt.guests = receipt.guests.filter(guest => guest.id !== id);
            receipt.items.forEach(each => each.guests.delete(id));
        } else if (toggleGuest !== undefined) {
            const { guests } = receipt.items[item];
            const id = Number(toggleGuest);
            if (!guests.delete(id)) guests.add(id);
            focusAgain = `[data-toggle-guest="${id}"][data-item="${item}"]`;
        } else if (toggleAll !== undefined) {
            const target = receipt.items[toggleAll];
            target.guests = target.guests.size === receipt.guests.length ?
                new Set() : new Set(receipt.guests.map(guest => guest.id));
            focusAgain = `[data-toggle-all="${toggleAll}"]`;
        } else if (splitItem !== undefined) {
            splitIntoUnits(Number(splitItem));
        } else {
            return;
        }
        renderReceipt();
        if (focusAgain) $('assignStep').querySelector(focusAgain).focus({ preventScroll: true });
    });
}
