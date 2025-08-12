const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_country
const countrySchema = new mongoose.Schema({
  c_id: { type: Number, required: true, unique: true, index: true },
  c_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'countries' });

// Create MongoDB model
const Country = mongoose.model('Country', countrySchema);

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
async function migrateCountryData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_country');
    const totalRecords = countResult[0].count;
    console.log(`Total country records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing country batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_country LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for c_id and c_name)
      const mongoDocs = rows.map(row => ({
        c_id: row.c_id,
        c_name: row.c_name
      }));

      // Insert batch into MongoDB
      try {
        await Country.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated country batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in country batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Country.create(doc);
          } catch (docError) {
            console.error(`Error inserting country document with c_id ${doc.c_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Country migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Country migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateCountryData();