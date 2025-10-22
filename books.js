const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;
const BOOKS_FILE = path.join(__dirname, 'books.json');

app.use(express.json())
async function readBooks() {
  try {
    const data = await fs.readFile(BOOKS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
     
      return [];
    } else {
      throw err;
    }
  }
}


async function writeBooks(books) {
  await fs.writeFile(BOOKS_FILE, JSON.stringify(books, null, 2));
}

app.get('/books', async (req, res) => {
  try {
    const books = await readBooks();
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books data.' });
  }
});


app.get('/books/available', async (req, res) => {
  try {
    const books = await readBooks();
    const availableBooks = books.filter(book => book.available === true);
    res.json(availableBooks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books data.' });
  }
});


app.post('/books', async (req, res) => {
  const { title, author, available } = req.body;

  if (typeof title !== 'string' || typeof author !== 'string' || typeof available !== 'boolean') {
    return res.status(400).json({ error: 'Invalid book data. Expecting {title:string, author:string, available:boolean}' });
  }

  try {
    const books = await readBooks();

   
    const maxId = books.reduce((max, b) => Math.max(max, b.id), 0);
    const newBook = {
      id: maxId + 1,
      title,
      author,
      available
    };

    books.push(newBook);
    await writeBooks(books);

    res.status(201).json(newBook);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add new book.' });
  }
});


app.put('/books/:id', async (req, res) => {
  const bookId = Number(req.params.id);
  if (isNaN(bookId)) {
    return res.status(400).json({ error: 'Invalid book ID.' });
  }

  const { title, author, available } = req.body;

  if (
    (title !== undefined && typeof title !== 'string') ||
    (author !== undefined && typeof author !== 'string') ||
    (available !== undefined && typeof available !== 'boolean')
  ) {
    return res.status(400).json({ error: 'Invalid book data types.' });
  }

  try {
    const books = await readBooks();
    const index = books.findIndex(b => b.id === bookId);

    if (index === -1) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    
    if (title !== undefined) books[index].title = title;
    if (author !== undefined) books[index].author = author;
    if (available !== undefined) books[index].available = available;

    await writeBooks(books);
    res.json(books[index]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update book.' });
  }
});

app.delete('/books/:id', async (req, res) => {
  const bookId = Number(req.params.id);
  if (isNaN(bookId)) {
    return res.status(400).json({ error: 'Invalid book ID.' });
  }

  try {
    const books = await readBooks();
    const index = books.findIndex(b => b.id === bookId);

    if (index === -1) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const deletedBook = books.splice(index, 1)[0];
    await writeBooks(books);

    res.json({ message: 'Book deleted.', book: deletedBook });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book.' });
  }
});


app.listen(PORT, () => {
  console.log(`Books API running at http://localhost:${PORT}`);
});
