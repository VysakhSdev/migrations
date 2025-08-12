const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_complexion
const complexionSchema = new mongoose.Schema({
  cmp_id: { type: Number, required: true, unique: true, index: true },
  cmp_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'complexions' });

// Create MongoDB model
const Complexion = mongoose.model('Complexion', complexionSchema);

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
async function migrateComplexionData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_complexion');
    const totalRecords = countResult[0].count;
    console.log(`Total complexion records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing complexion batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_complexion LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for cmp_id and cmp_name)
      const mongoDocs = rows.map(row => ({
        cmp_id: row.cmp_id,
        cmp_name: row.cmp_name
      }));

      // Insert batch into MongoDB
      try {
        await Complexion.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated complexion batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in complexion batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Complexion.create(doc);
          } catch (docError) {
            console.error(`Error inserting complexion document with cmp_id ${doc.cmp_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Complexion migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Complexion migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateComplexionData();