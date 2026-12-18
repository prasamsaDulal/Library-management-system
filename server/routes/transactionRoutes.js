
const express = require("express");
const router = express.Router();

const Transaction = require("../models/transaction");
const Book = require("../models/book");

// Get all transactions
router.get("/", async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate("book")
      .populate("member");

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Issue a book
router.post("/issue", async (req, res) => {
  try {
    const { book, member } = req.body;

    const bookRecord = await Book.findById(book);

    if (!bookRecord) {
      return res.status(404).json({ message: "Book not found" });
    }

    if (bookRecord.available <= 0) {
      return res.status(400).json({ message: "Book is unavailable" });
    }

    const transaction = new Transaction({
      book,
      member
    });

    await transaction.save();

    bookRecord.available -= 1;
    await bookRecord.save();

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Return a book
router.put("/return/:id", async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    if (transaction.status === "Returned") {
      return res.status(400).json({ message: "Book already returned" });
    }

    const book = await Book.findById(transaction.book);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    transaction.status = "Returned";
    transaction.returnDate = new Date();

    book.available += 1;

    await transaction.save();
    await book.save();

    res.json({ message: "Book returned successfully", transaction });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
