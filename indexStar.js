const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_birthstar
const birthStarSchema = new mongoose.Schema({
  sr_id: { type: Number, required: true, unique: true, index: true },
  sr_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'birth_stars' });

// Create MongoDB model
const BirthStar = mongoose.model('BirthStar', birthStarSchema);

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
async function migrateBirthStarData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_birthstar');
    const totalRecords = countResult[0].count;
    console.log(`Total birth star records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing birth star batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_birthstar LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for sr_id and sr_name)
      const mongoDocs = rows.map(row => ({
        sr_id: row.sr_id,
        sr_name: row.sr_name
      }));

      // Insert batch into MongoDB
      try {
        await BirthStar.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated birth star batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in birth star batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await BirthStar.create(doc);
          } catch (docError) {
            console.error(`Error inserting birth star document with sr_id ${doc.sr_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Birth star migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Birth star migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateBirthStarData();