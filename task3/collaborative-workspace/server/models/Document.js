const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
    _id: { type: String, required: true }, // We will use unique strings or UUIDs as IDs
    title: { type: String, default: "Untitled Document" },
    content: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model('Document', DocumentSchema);