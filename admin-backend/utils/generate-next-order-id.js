const ConsumedOrderId = require('../Models/ConsumedOrderId');

const generateNextOrderId = async () => {


    const previousOrder = await ConsumedOrderId.findOne().sort({ date: -1 });

    const currentDate = new Date();

    const year = currentDate.getFullYear().toString().slice(2, 4);
    let month = (currentDate.getMonth() + 1).toString(); // Month is 0-indexed, so add 1
    month = month.length === 1 ? `0${month}` : month;
    let day = currentDate.getDate().toString();
    day = day.length === 1 ? `0${day}` : day;

    let newOrderId;

    if (previousOrder && previousOrder.orderId) {
        const previousYear = previousOrder.orderId.slice(4, 6);
        const currentYear = currentDate.getFullYear().toString().slice(2, 4);

        const lastSequence = Number(previousOrder.orderId.slice(6)); // Get the sequence number from the end
        const incrementedSequence = (lastSequence + 1).toString().padStart(6, '0');
        newOrderId = `PO${month}${year}${incrementedSequence}`;

        if (previousYear != currentYear) {
            newOrderId = `PO${month}${year}000001`;
        }
    } else {
        newOrderId = `PO${month}${year}000001`; // First order of the day
    }

    const occupiedOrderId = new ConsumedOrderId({
        orderId: newOrderId,
        date: currentDate
    });

    await occupiedOrderId.save()

    return newOrderId;
}

module.exports = { generateNextOrderId }