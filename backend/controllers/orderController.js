const Order = require("../models/Order");
const Product = require("../models/Product");

// POST /api/orders (Create order with atomic stock verification & server price calculation)
const createOrder = async (req, res, next) => {
  const decrementedItems = [];

  try {
    const { items, shippingDetails, paymentMethod } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400);
      throw new Error("Your cart is empty");
    }

    if (
      !shippingDetails ||
      !shippingDetails.fullName ||
      !shippingDetails.phone ||
      !shippingDetails.address ||
      !shippingDetails.city ||
      !shippingDetails.state ||
      !shippingDetails.postalCode
    ) {
      res.status(400);
      throw new Error("Complete shipping address details are required");
    }

    const orderItemsSnapshot = [];
    let subtotal = 0;

    // Atomically validate stock & decrement per item to prevent race-condition overselling
    for (const item of items) {
      const qty = parseInt(item.quantity, 10);
      if (!item.productId || isNaN(qty) || qty < 1) {
        res.status(400);
        throw new Error("Invalid product quantity in cart");
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );

      if (!updatedProduct) {
        const checkProd = await Product.findById(item.productId);
        const prodName = checkProd ? checkProd.name : "Selected item";
        res.status(400);
        throw new Error(`Insufficient stock available for "${prodName}"`);
      }

      decrementedItems.push({ productId: updatedProduct._id, qty });

      // Use authoritative database price snapshot
      const lineTotal = updatedProduct.price * qty;
      subtotal += lineTotal;

      orderItemsSnapshot.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        image: updatedProduct.image,
        quantity: qty,
      });
    }

    const shippingFee = subtotal >= 100 ? 0 : 10;
    const totalAmount = Number((subtotal + shippingFee).toFixed(2));
    const safePaymentMethod =
      paymentMethod === "Simulated Online Payment"
        ? "Simulated Online Payment"
        : "Cash on Delivery";

    const order = await Order.create({
      user: req.user._id,
      items: orderItemsSnapshot,
      subtotal: Number(subtotal.toFixed(2)),
      shippingFee,
      totalAmount,
      shippingDetails: {
        fullName: shippingDetails.fullName.trim(),
        phone: shippingDetails.phone.trim(),
        address: shippingDetails.address.trim(),
        city: shippingDetails.city.trim(),
        state: shippingDetails.state.trim(),
        postalCode: shippingDetails.postalCode.trim(),
      },
      paymentMethod: safePaymentMethod,
      paymentStatus:
        safePaymentMethod === "Simulated Online Payment" ? "Paid (Simulated)" : "Pending",
      orderStatus: "Pending",
    });

    res.status(201).json({
      success: true,
      data: order,
    });
  } catch (error) {
    // Compensating rollback if a subsequent item in the order fails stock check
    for (const rollback of decrementedItems) {
      await Product.findByIdAndUpdate(rollback.productId, {
        $inc: { stock: rollback.qty },
      });
    }
    next(error);
  }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    // Allow access only to order owner or Admin
    if (
      order.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== "Admin"
    ) {
      res.status(403);
      throw new Error("Not authorized to view this order");
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders (Admin: all orders)
const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== "All") {
      filter.orderStatus = status;
    }

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/orders/:id/status (Admin)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus } = req.body;
    const allowed = [
      "Pending",
      "Confirmed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowed.includes(orderStatus)) {
      res.status(400);
      throw new Error("Invalid order status value");
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    // Restore stock if cancelling a non-cancelled order
    if (orderStatus === "Cancelled" && order.orderStatus !== "Cancelled") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
    }

    order.orderStatus = orderStatus;
    const updated = await order.save();

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
};