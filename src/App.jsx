
import Login from "./login.jsx";
import { useEffect, useState, useCallback } from "react";
import API from "./api";

import {
  LayoutDashboard,
  BookOpen,
  Users,
  ClipboardList,
  Search,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Library,
  Menu,
  X,
  LogOut,
  CheckCircle,
  Clock,
} from "lucide-react";

import "./App.css";

function App() {
  // Authentication
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Navigation
  const [page, setPage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  // MongoDB data
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [records, setRecords] = useState([]);

  // UI states
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showBookForm, setShowBookForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);

  // Book form
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    category: "",
    isbn: "",
    quantity: 1,
  });

  // Member form
  const [memberForm, setMemberForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  // Issue form
  const [issueForm, setIssueForm] = useState({
    bookId: "",
    memberId: "",
    dueDate: "",
  });

  // ----------------------------------
  // DATA FETCHING FROM MONGODB
  // ----------------------------------

  const fetchBooks = useCallback(async () => {
    const response = await API.get("/books");

    const data = Array.isArray(response.data)
      ? response.data
      : response.data.books || [];

    setBooks(
      data.map((book) => ({
        ...book,
        id: book._id || book.id,
        quantity: Number(book.quantity || 0),
        available: Number(
          book.available ?? book.quantity ?? 0
        ),
      }))
    );
  }, []);

  const fetchMembers = useCallback(async () => {
    const response = await API.get("/members");

    const data = Array.isArray(response.data)
      ? response.data
      : response.data.members || [];

    setMembers(
      data.map((member) => ({
        ...member,
        id: member._id || member.id,
      }))
    );
  }, []);

  const fetchTransactions = useCallback(async () => {
    const response = await API.get("/transactions");

    const data = Array.isArray(response.data)
      ? response.data
      : response.data.transactions || [];

    setRecords(
      data.map((transaction) => {
        const book =
          transaction.book &&
          typeof transaction.book === "object"
            ? transaction.book
            : null;

        const member =
          transaction.member &&
          typeof transaction.member === "object"
            ? transaction.member
            : null;

        const status = String(
          transaction.status || ""
        ).toLowerCase();

        const returned =
          transaction.returned === true ||
          status === "returned";

        return {
          ...transaction,

          id: transaction._id || transaction.id,

          bookId: book?._id || transaction.bookId || transaction.book,

          memberId:
            member?._id ||
            transaction.memberId ||
            transaction.member,

          bookTitle:
            transaction.bookTitle ||
            book?.title ||
            "Unknown Book",

          memberName:
            transaction.memberName ||
            member?.name ||
            "Unknown Member",

          issueDate: transaction.issueDate
            ? new Date(transaction.issueDate).toLocaleDateString()
            : "",

          dueDate: transaction.dueDate
            ? String(transaction.dueDate).slice(0, 10)
            : "",

          returnDate: transaction.returnDate
            ? new Date(transaction.returnDate).toLocaleDateString()
            : "",

          returned,
        };
      })
    );
  }, []);

  // Load all application data
  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchBooks(),
        fetchMembers(),
        fetchTransactions(),
      ]);
    } catch (err) {
      console.error("Data loading error:", err);

      const message =
        err.response?.data?.message ||
        "Unable to load library data. Please check your backend server.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [fetchBooks, fetchMembers, fetchTransactions]);

  // Load data after login
  useEffect(() => {
    if (isLoggedIn) {
      loadAllData();
    }
  }, [isLoggedIn, loadAllData]);

  // ----------------------------------
  // LOGIN AND LOGOUT
  // ----------------------------------

  function handleLogin() {
    setIsLoggedIn(true);
  }

  function handleLogout() {
    setIsLoggedIn(false);

    setBooks([]);
    setMembers([]);
    setRecords([]);

    setPage("Dashboard");
    setSearch("");
  }

  // ----------------------------------
  // DASHBOARD CALCULATIONS
  // ----------------------------------

  const availableBooks = books.reduce(
    (total, book) =>
      total + Number(book.available ?? book.quantity ?? 0),
    0
  );

  const issuedRecords = records.filter(
    (record) => !record.returned
  );

  const overdueRecords = issuedRecords.filter((record) => {
    if (!record.dueDate) return false;

    return (
      new Date(record.dueDate + "T00:00:00") <
      new Date(new Date().toDateString())
    );
  });

  // Search books
  const filteredBooks = books.filter((book) =>
    `${book.title} ${book.author} ${book.category} ${book.isbn}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Search members
  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.email} ${member.phone}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // ----------------------------------
  // BOOK MANAGEMENT
  // ----------------------------------

  function resetBookForm() {
    setBookForm({
      title: "",
      author: "",
      category: "",
      isbn: "",
      quantity: 1,
    });

    setEditingBook(null);
    setShowBookForm(false);
  }

  async function saveBook(e) {
    e.preventDefault();

    const quantity = Number(bookForm.quantity);

    if (!Number.isInteger(quantity) || quantity < 0) {
      alert("Enter a valid non-negative whole number.");
      return;
    }

    try {
      if (editingBook) {
        const issuedCount =
          Number(editingBook.quantity) -
          Number(editingBook.available);

        if (quantity < issuedCount) {
          alert(
            "Quantity cannot be less than the number of issued copies."
          );
          return;
        }

        await API.put(`/books/${editingBook.id}`, {
          ...bookForm,
          quantity,
          available: quantity - issuedCount,
        });

        alert("Book updated successfully!");
      } else {
        await API.post("/books", {
          ...bookForm,
          quantity,
          available: quantity,
        });

        alert("Book added successfully!");
      }

      await fetchBooks();
      resetBookForm();
    } catch (err) {
      console.error("Book saving error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to save book. Please check the backend."
      );
    }
  }

  function editBook(book) {
    setEditingBook(book);

    setBookForm({
      title: book.title || "",
      author: book.author || "",
      category: book.category || "",
      isbn: book.isbn || "",
      quantity: book.quantity ?? 1,
    });

    setShowBookForm(true);
  }

  async function deleteBook(id) {
    const hasActiveIssue = records.some(
      (record) =>
        String(record.bookId) === String(id) &&
        !record.returned
    );

    if (hasActiveIssue) {
      alert(
        "This book has active issue records. Return it before deleting."
      );
      return;
    }

    if (!window.confirm("Are you sure you want to delete this book?")) {
      return;
    }

    try {
      await API.delete(`/books/${id}`);

      await fetchBooks();

      alert("Book deleted successfully!");
    } catch (err) {
      console.error("Book deletion error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to delete book."
      );
    }
  }

  // ----------------------------------
  // MEMBER MANAGEMENT
  // ----------------------------------

  async function saveMember(e) {
    e.preventDefault();

    try {
      await API.post("/members", memberForm);

      await fetchMembers();

      setMemberForm({
        name: "",
        email: "",
        phone: "",
      });

      setShowMemberForm(false);

      alert("Member added successfully!");
    } catch (err) {
      console.error("Member saving error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to add member."
      );
    }
  }

  async function deleteMember(id) {
    const hasActiveIssue = records.some(
      (record) =>
        String(record.memberId) === String(id) &&
        !record.returned
    );

    if (hasActiveIssue) {
      alert(
        "This member has books that have not been returned."
      );
      return;
    }

    if (!window.confirm("Delete this member?")) {
      return;
    }

    try {
      await API.delete(`/members/${id}`);

      await fetchMembers();

      alert("Member deleted successfully!");
    } catch (err) {
      console.error("Member deletion error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to delete member."
      );
    }
  }

  // ----------------------------------
  // ISSUE BOOK
  // ----------------------------------

  async function issueBook(e) {
    e.preventDefault();

    const book = books.find(
      (b) => String(b.id) === String(issueForm.bookId)
    );

    const member = members.find(
      (m) => String(m.id) === String(issueForm.memberId)
    );

    if (!book || !member) {
      alert("Please select a valid book and member.");
      return;
    }

    if (
      Number(book.available ?? book.quantity) <= 0
    ) {
      alert("No copies of this book are available.");
      return;
    }

    if (!issueForm.dueDate) {
      alert("Please select a due date.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(
      issueForm.dueDate + "T00:00:00"
    );

    if (dueDate < today) {
      alert("Please select a valid due date.");
      return;
    }

    try {
      await API.post("/transactions/issue", {
        book: book.id,
        member: member.id,
        dueDate: issueForm.dueDate,
      });

      await loadAllData();

      setIssueForm({
        bookId: "",
        memberId: "",
        dueDate: "",
      });

      alert("Book issued successfully!");
    } catch (err) {
      console.error("Book issuing error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to issue book."
      );
    }
  }

  // ----------------------------------
  // RETURN BOOK
  // ----------------------------------

  async function returnBook(record) {
    if (!window.confirm(`Return "${record.bookTitle}"?`)) {
      return;
    }

    try {
      await API.put(
        `/transactions/return/${record.id}`
      );

      await loadAllData();

      alert("Book returned successfully!");
    } catch (err) {
      console.error("Book return error:", err);

      alert(
        err.response?.data?.message ||
          "Unable to return book."
      );
    }
  }

  // ----------------------------------
  // NAVIGATION
  // ----------------------------------

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Books", icon: BookOpen },
    { name: "Members", icon: Users },
    { name: "Issue & Return", icon: ClipboardList },
  ];

  function navigate(name) {
    setPage(name);
    setSearch("");
    setMobileMenu(false);
  }

  const pageDescription = {
    Dashboard: "Here's what's happening in your library today.",
    Books: "Manage your library book collection.",
    Members: "Manage registered library members.",
    "Issue & Return": "Manage book borrowing and returns.",
  };

  // Show login page
  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  // ----------------------------------
  // MAIN APPLICATION
  // ----------------------------------

  return (
    <div className="app-layout">

      {mobileMenu && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          mobileMenu ? "sidebar-open" : ""
        }`}
      >
        <div className="brand">
          <div className="brand-icon">
            <Library size={25} />
          </div>

          <div>
            <h2>LibraDesk</h2>
            <span>Library Management</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="nav-label">MAIN MENU</p>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  page === item.name ? "active" : ""
                }`}
                onClick={() => navigate(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">A</div>

          <div className="admin-info">
            <strong>Administrator</strong>
            <span>Library Admin</span>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Pages / <strong>{page}</strong>
          </div>

          <div className="topbar-right">
            <span className="admin-status">
              <span /> System Online
            </span>

            <div className="top-avatar">A</div>
          </div>
        </header>

        {/* PAGE CONTENT */}

        <section className="page-content">

          {/* LOADING MESSAGE */}

          {loading && (
            <div className="panel">
              <p>Loading library data from MongoDB...</p>
            </div>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="panel">
              <p>{error}</p>

              <button
                className="primary-btn"
                onClick={loadAllData}
              >
                <RotateCcw size={16} />
                Retry
              </button>
            </div>
          )}

          {/* PAGE HEADING */}

          <div className="page-heading">
            <div>
              <h1>{page}</h1>
              <p>{pageDescription[page]}</p>
            </div>

            {page === "Books" && (
              <button
                className="primary-btn"
                onClick={() => {
                  setEditingBook(null);

                  setBookForm({
                    title: "",
                    author: "",
                    category: "",
                    isbn: "",
                    quantity: 1,
                  });

                  setShowBookForm(true);
                }}
              >
                <Plus size={18} />
                Add New Book
              </button>
            )}

            {page === "Members" && (
              <button
                className="primary-btn"
                onClick={() => setShowMemberForm(true)}
              >
                <Plus size={18} />
                Add Member
              </button>
            )}
          </div>

          {/* DASHBOARD */}

          {page === "Dashboard" && (
            <>
              <div className="stats-grid">

                <StatCard
                  title="Total Books Available"
                  value={availableBooks}
                  icon={<BookOpen />}
                  color="blue"
                />

                <StatCard
                  title="Registered Members"
                  value={members.length}
                  icon={<Users />}
                  color="purple"
                />

                <StatCard
                  title="Books Issued"
                  value={issuedRecords.length}
                  icon={<ClipboardList />}
                  color="orange"
                />

                <StatCard
                  title="Overdue Books"
                  value={overdueRecords.length}
                  icon={<Clock />}
                  color="red"
                />

              </div>

              <div className="dashboard-grid">

                {/* RECENT TRANSACTIONS */}

                <div className="panel">
                  <div className="panel-heading">
                    <h3>Recent Transactions</h3>

                    <button
                      className="text-btn"
                      onClick={() => navigate("Issue & Return")}
                    >
                      View All
                    </button>
                  </div>

                  {records.length === 0 ? (
                    <EmptyState message="No transactions yet." />
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Book</th>
                            <th>Member</th>
                            <th>Issue Date</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {[...records]
                            .reverse()
                            .slice(0, 5)
                            .map((r) => (
                              <tr key={r.id}>
                                <td>{r.bookTitle}</td>
                                <td>{r.memberName}</td>
                                <td>{r.issueDate}</td>

                                <td>
                                  <Status
                                    returned={r.returned}
                                    overdue={
                                      !r.returned &&
                                      r.dueDate &&
                                      new Date(
                                        r.dueDate + "T00:00:00"
                                      ) <
                                        new Date(
                                          new Date().toDateString()
                                        )
                                    }
                                  />
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* QUICK ACTIONS */}

                <div className="panel quick-panel">
                  <h3>Quick Actions</h3>

                  <button onClick={() => navigate("Books")}>
                    <BookOpen />
                    Manage Books
                    <span>→</span>
                  </button>

                  <button onClick={() => navigate("Members")}>
                    <Users />
                    Manage Members
                    <span>→</span>
                  </button>

                  <button
                    onClick={() => navigate("Issue & Return")}
                  >
                    <ClipboardList />
                    Issue a Book
                    <span>→</span>
                  </button>
                </div>

              </div>

              {/* WELCOME PANEL */}

              <div className="panel welcome-panel">
                <div>
                  <h3>Welcome to LibraDesk!</h3>

                  <p>
                    Manage your library resources efficiently
                    from one place.
                  </p>
                </div>

                <Library size={48} />
              </div>
            </>
          )}

          {/* BOOKS PAGE */}

          {page === "Books" && (
            <div className="panel">

              <div className="panel-heading">
                <h3>All Books ({books.length})</h3>

                <SearchBox
                  value={search}
                  onChange={setSearch}
                  placeholder="Search books..."
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Book Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>ISBN</th>
                      <th>Available</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredBooks.map((book) => (
                      <tr key={book.id}>
                        <td>
                          <strong>{book.title}</strong>
                        </td>

                        <td>{book.author}</td>

                        <td>
                          <span className="category-tag">
                            {book.category}
                          </span>
                        </td>

                        <td>{book.isbn}</td>

                        <td>
                          <span
                            className={
                              (book.available ?? book.quantity) > 0
                                ? "available"
                                : "unavailable"
                            }
                          >
                            {book.available ?? book.quantity}
                          </span>
                        </td>

                        <td>
                          <div className="action-buttons">

                            <button
                              className="edit-btn"
                              title="Edit"
                              onClick={() => editBook(book)}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="delete-btn"
                              title="Delete"
                              onClick={() => deleteBook(book.id)}
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredBooks.length === 0 && (
                  <EmptyState message="No books found." />
                )}
              </div>
            </div>
          )}

          {/* MEMBERS PAGE */}

          {page === "Members" && (
            <div className="panel">

              <div className="panel-heading">
                <h3>All Members ({members.length})</h3>

                <SearchBox
                  value={search}
                  onChange={setSearch}
                  placeholder="Search members..."
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Member Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <strong>{member.name}</strong>
                        </td>

                        <td>{member.email}</td>
                        <td>{member.phone}</td>

                        <td>
                          <button
                            className="delete-btn"
                            onClick={() => deleteMember(member.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredMembers.length === 0 && (
                  <EmptyState message="No members found." />
                )}
              </div>
            </div>
          )}

          {/* ISSUE AND RETURN PAGE */}

          {page === "Issue & Return" && (
            <>

              {/* ISSUE BOOK FORM */}

              <div className="panel issue-panel">
                <h3>Issue a Book</h3>

                <form
                  onSubmit={issueBook}
                  className="issue-form"
                >
                  <label>
                    Select Book

                    <select
                      value={issueForm.bookId}
                      onChange={(e) =>
                        setIssueForm({
                          ...issueForm,
                          bookId: e.target.value,
                        })
                      }
                      required
                    >
                      <option value="">Choose a book</option>

                      {books
                        .filter(
                          (b) =>
                            (b.available ?? b.quantity) > 0
                        )
                        .map((b) => (
                          <option
                            key={b.id}
                            value={b.id}
                          >
                            {b.title} (
                            {b.available ?? b.quantity} available)
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    Select Member

                    <select
                      value={issueForm.memberId}
                      onChange={(e) =>
                        setIssueForm({
                          ...issueForm,
                          memberId: e.target.value,
                        })
                      }
                      required
                    >
                      <option value="">Choose a member</option>

                      {members.map((m) => (
                        <option
                          key={m.id}
                          value={m.id}
                        >
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Due Date

                    <input
                      type="date"
                      min={new Date().toLocaleDateString("en-CA")}
                      value={issueForm.dueDate}
                      onChange={(e) =>
                        setIssueForm({
                          ...issueForm,
                          dueDate: e.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <button
                    className="primary-btn"
                    type="submit"
                  >
                    <Plus size={17} />
                    Issue Book
                  </button>
                </form>
              </div>

              {/* CURRENTLY ISSUED BOOKS */}

              <div className="panel">
                <div className="panel-heading">
                  <h3>
                    Issued Books ({issuedRecords.length})
                  </h3>

                  <SearchBox
                    value={search}
                    onChange={setSearch}
                    placeholder="Search transactions..."
                  />
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Member</th>
                        <th>Issue Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {issuedRecords
                        .filter((r) =>
                          `${r.bookTitle} ${r.memberName}`
                            .toLowerCase()
                            .includes(search.toLowerCase())
                        )
                        .map((r) => (
                          <tr key={r.id}>
                            <td>
                              <strong>{r.bookTitle}</strong>
                            </td>

                            <td>{r.memberName}</td>
                            <td>{r.issueDate}</td>
                            <td>{r.dueDate}</td>

                            <td>
                              <Status
                                returned={false}
                                overdue={
                                  r.dueDate &&
                                  new Date(
                                    r.dueDate + "T00:00:00"
                                  ) <
                                    new Date(
                                      new Date().toDateString()
                                    )
                                }
                              />
                            </td>

                            <td>
                              <button
                                className="return-btn"
                                onClick={() => returnBook(r)}
                              >
                                <RotateCcw size={15} />
                                Return
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {issuedRecords.length === 0 && (
                    <EmptyState message="No books are currently issued." />
                  )}
                </div>
              </div>

              {/* RETURNED BOOKS */}

              <div className="panel">
                <div className="panel-heading">
                  <h3>Returned Books</h3>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Member</th>
                        <th>Issue Date</th>
                        <th>Return Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {records
                        .filter((r) => r.returned)
                        .map((r) => (
                          <tr key={r.id}>
                            <td>{r.bookTitle}</td>
                            <td>{r.memberName}</td>
                            <td>{r.issueDate}</td>
                            <td>{r.returnDate}</td>

                            <td>
                              <span className="status returned">
                                <CheckCircle size={13} />
                                Returned
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {records.every((r) => !r.returned) && (
                    <EmptyState message="No returned books yet." />
                  )}
                </div>
              </div>

            </>
          )}

        </section>
      </main>

      {/* ADD / EDIT BOOK MODAL */}

      {showBookForm && (
        <Modal
          title={editingBook ? "Edit Book" : "Add New Book"}
          onClose={resetBookForm}
        >
          <form
            className="modal-form"
            onSubmit={saveBook}
          >
            <label>
              Book Title

              <input
                required
                value={bookForm.title}
                onChange={(e) =>
                  setBookForm({
                    ...bookForm,
                    title: e.target.value,
                  })
                }
                placeholder="Enter book title"
              />
            </label>

            <label>
              Author

              <input
                required
                value={bookForm.author}
                onChange={(e) =>
                  setBookForm({
                    ...bookForm,
                    author: e.target.value,
                  })
                }
                placeholder="Enter author name"
              />
            </label>

            <label>
              Category

              <input
                required
                value={bookForm.category}
                onChange={(e) =>
                  setBookForm({
                    ...bookForm,
                    category: e.target.value,
                  })
                }
                placeholder="e.g. Fiction"
              />
            </label>

            <label>
              ISBN

              <input
                required
                value={bookForm.isbn}
                onChange={(e) =>
                  setBookForm({
                    ...bookForm,
                    isbn: e.target.value,
                  })
                }
                placeholder="Enter ISBN"
              />
            </label>

            <label>
              Quantity

              <input
                type="number"
                min="0"
                required
                value={bookForm.quantity}
                onChange={(e) =>
                  setBookForm({
                    ...bookForm,
                    quantity: e.target.value,
                  })
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={resetBookForm}
              >
                Cancel
              </button>

              <button
                className="primary-btn"
                type="submit"
              >
                {editingBook ? "Update Book" : "Save Book"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ADD MEMBER MODAL */}

      {showMemberForm && (
        <Modal
          title="Add New Member"
          onClose={() => setShowMemberForm(false)}
        >
          <form
            className="modal-form"
            onSubmit={saveMember}
          >
            <label>
              Full Name

              <input
                required
                value={memberForm.name}
                onChange={(e) =>
                  setMemberForm({
                    ...memberForm,
                    name: e.target.value,
                  })
                }
                placeholder="Enter full name"
              />
            </label>

            <label>
              Email Address

              <input
                type="email"
                required
                value={memberForm.email}
                onChange={(e) =>
                  setMemberForm({
                    ...memberForm,
                    email: e.target.value,
                  })
                }
                placeholder="Enter email"
              />
            </label>

            <label>
              Phone Number

              <input
                required
                value={memberForm.phone}
                onChange={(e) =>
                  setMemberForm({
                    ...memberForm,
                    phone: e.target.value,
                  })
                }
                placeholder="Enter phone number"
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setShowMemberForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-btn"
              >
                Save Member
              </button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}

// ----------------------------------
// STATISTICS CARD
// ----------------------------------

function StatCard({ title, value, icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        {icon}
      </div>

      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

// ----------------------------------
// SEARCH BOX
// ----------------------------------

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="search-box">
      <Search size={17} />

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

// ----------------------------------
// TRANSACTION STATUS
// ----------------------------------

function Status({ returned, overdue }) {
  if (returned) {
    return (
      <span className="status returned">
        <CheckCircle size={13} />
        Returned
      </span>
    );
  }

  if (overdue) {
    return (
      <span className="status overdue">
        <Clock size={13} />
        Overdue
      </span>
    );
  }

  return (
    <span className="status issued">
      <Clock size={13} />
      Issued
    </span>
  );
}

// ----------------------------------
// EMPTY STATE
// ----------------------------------

function EmptyState({ message }) {
  return (
    <div className="empty-state">
      <BookOpen size={25} />
      <p>{message}</p>
    </div>
  );
}

// ----------------------------------
// MODAL COMPONENT
// ----------------------------------

function Modal({ title, children, onClose }) {
  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <h3>{title}</h3>

          <button
            type="button"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

export default App;
