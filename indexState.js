const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_country (dependency for c_id reference)
const countrySchema = new mongoose.Schema({
  c_id: { type: Number, required: true, unique: true, index: true },
  c_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'countries' });

const Country = mongoose.model('Country', countrySchema);

// MongoDB Schema for mt_state
const stateSchema = new mongoose.Schema({
  s_id: { type: Number, required: true, unique: true, index: true },
  s_name: { type: String, required: true, maxlength: 45 },
  c_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Country', required: true, index: true }
}, { collection: 'states' });

// Create MongoDB model
const State = mongoose.model('State', stateSchema);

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
async function migrateStateData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_state');
    const totalRecords = countResult[0].count;
    console.log(`Total state records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing state batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_state LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = [];
      for (const row of rows) {
        // Find the corresponding country _id in MongoDB based on c_id
        const country = await Country.findOne({ c_id: row.c_id });
        if (!country) {
          console.warn(`Country not found for c_id: ${row.c_id}. Skipping state with s_id: ${row.s_id}.`);
          continue;
        }

        mongoDocs.push({
          s_id: row.s_id,
          s_name: row.s_name,
          c_id: country._id // Use MongoDB ObjectId instead of MySQL c_id
        });
      }

      // Insert batch into MongoDB
      try {
        await State.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated state batch: ${offset} to ${offset + mongoDocs.length}`);
      } catch (batchError) {
        console.error(`Error in state batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await State.create(doc);
          } catch (docError) {
            console.error(`Error inserting state document with s_id ${doc.s_id}:`, docError.message);
          }
        }
      }
    }

    console.log('State migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('State migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateStateData();