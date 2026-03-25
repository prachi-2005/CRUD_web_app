const express = require('express');
const Item = require('../models/Item');
const auth = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/items – List all items for the logged-in user
router.get('/', async (req, res) => {
  try {
    const items = await Item.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    console.error('Get items error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/items – Create a new item
router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Title is required.' });
    }

    const item = new Item({
      title,
      description: description || '',
      user: req.user.id
    });

    await item.save();
    res.status(201).json({ message: 'Item created!', item });
  } catch (err) {
    console.error('Create item error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/items/:id – Update an item (owner only)
router.put('/:id', async (req, res) => {
  try {
    const { title, description } = req.body;

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (item.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    if (title !== undefined) item.title = title;
    if (description !== undefined) item.description = description;

    await item.save();
    res.json({ message: 'Item updated!', item });
  } catch (err) {
    console.error('Update item error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/items/:id – Delete an item (owner only)
router.delete('/:id', async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (item.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    await Item.findByIdAndDelete(req.params.id);
    res.json({ message: 'Item deleted!' });
  } catch (err) {
    console.error('Delete item error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
