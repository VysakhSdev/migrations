const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_religion (dependency for ct_relig reference)
const religionSchema = new mongoose.Schema({
  rg_id: { type: Number, required: true, unique: true, index: true },
  rg_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'religions' });

const Religion = mongoose.model('Religion', religionSchema);

// MongoDB Schema for mt_cast
const castSchema = new mongoose.Schema({
  ct_id: { type: Number, required: true, unique: true, index: true },
  ct_name: { type: String, required: true, maxlength: 45 },
  ct_relig: { type: mongoose.Schema.Types.ObjectId, ref: 'Religion', required: true, index: true }
}, { collection: 'casts' });

// Create MongoDB model
const Cast = mongoose.model('Cast', castSchema);

// MySQL and MongoDB connection configurations
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

const mongoUri = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

// Batch size for processing
const BATCH_SIZE = 40000;

// Main migration function
async function migrateCastData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_cast');
    const totalRecords = countResult[0].count;
    console.log(`Total cast records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing cast batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_cast LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = [];
      for (const row of rows) {
        // Find the corresponding religion _id in MongoDB based on ct_relig
        const religion = await Religion.findOne({ rg_id: row.ct_relig });
        if (!religion) {
          console.warn(`Religion not found for ct_relig: ${row.ct_relig}. Skipping cast with ct_id: ${row.ct_id}.`);
          continue;
        }

        mongoDocs.push({
          ct_id: row.ct_id,
          ct_name: row.ct_name,
          ct_relig: religion._id // Use MongoDB ObjectId instead of MySQL ct_relig
        });
      }

      // Insert batch into MongoDB
      try {
        await Cast.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated cast batch: ${offset} to ${offset + mongoDocs.length}`);
      } catch (batchError) {
        console.error(`Error in cast batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Cast.create(doc);
          } catch (docError) {
            console.error(`Error inserting cast document with ct_id ${doc.ct_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Cast migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Cast migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateCastData();