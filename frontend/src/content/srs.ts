/**
 * The SRS (docs/SRS.docx) by Muhammad Abdullah, reproduced with the author's wording,
 * requirement IDs and numbers. Left out on purpose: the template's table of contents
 * (the side menu replaces it), the university template instructions under the second
 * "3.1 External Interface Requirements" heading (3.1.1 System Interfaces to
 * 3.1.5 Communications Interfaces, including the "Microsoft SQL Server 7" example) and
 * unfilled placeholders (the empty signature and "<date>" cells, the stray "…" and ".").
 */
import dataFlowDiagram from './srs-diagrams/data-flow-diagram.png'
import sequenceDiagram from './srs-diagrams/sequence-diagram.png'
import stateTransitionDiagram from './srs-diagrams/state-transition-diagram.png'
import systemArchitecture from './srs-diagrams/system-architecture.png'
import type { DocSection } from './types'

const nfrHead = (second: string) => ['ID', second, 'Requirement Specification']

/** 3.5.2 Reliability and 3.5.3 Availability contain the same table in the SRS. */
const reliabilityRows: string[][] = [
  [
    'R-1',
    'System Availability',
    'The system **shall** maintain an uptime of **99.5%**, ensuring that the fraud detection service is available to analysts and external APIs around the clock.',
  ],
  [
    'R-2',
    'Mean Time to Failure (MTTF)',
    'The backend services (FastAPI and TensorFlow) **shall** be designed to operate for at least **500 hours** of continuous execution without requiring a manual restart or experiencing a crash.',
  ],
  [
    'R-3',
    'Mean Time to Repair (MTTR)',
    'In the event of a system failure, the **Azure App Service** must be configured to automatically restart the Docker containers, achieving a recovery time of less than **60 seconds**.',
  ],
  [
    'R-4',
    'Data Consistency',
    'The system **shall** implement transactional integrity; if a write to **Firebase** fails, the classification result must be cached or retried to ensure no fraud logs are lost.',
  ],
  [
    'R-5',
    'Model Stability',
    'The **TensorFlow** inference engine **shall** handle "Out-of-Distribution" (OOD) data gracefully by returning a "Low Confidence" warning rather than a random classification or a system crash.',
  ],
  [
    'R-6',
    'Fault Tolerance',
    'The system **shall** continue to provide classification results even if the secondary analytics dashboard (frontend) is down, provided the API endpoints are reachable.',
  ],
  [
    'R-7',
    'Graceful Degradation',
    'If the connection to the primary **Firebase** database is lost, the system **shall** log transactions to a local failover file to prevent data loss until connectivity is restored.',
  ],
]

export const SRS_SECTIONS: DocSection[] = [
  {
    id: 'srs-document',
    title: 'Document information',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: '**Intelligent Credit Card Fraud Detection System Using Machine Learning.**',
      },
      { type: 'p', text: 'Software Requirements Specification Document' },
      {
        type: 'p',
        text: 'Muhammad Abdullah · Session: 2023 - 2027 | Computer science/The ISlamia university bahawalpur · 26.04.2026',
      },
      {
        type: 'table',
        caption: 'Revision History',
        head: ['Date', 'Description', 'Author', 'Comments'],
        rows: [['26-04-2026', 'Version-1', 'Muhammad Abdullah', 'First Revision']],
      },
      {
        type: 'p',
        text: 'The following Software Requirements Specification has been accepted and approved by the following:',
      },
      {
        type: 'table',
        caption: 'Document Approval',
        head: ['Printed Name', 'Title'],
        rows: [['Sir Ali Samad', 'Supervisor, CSIT 21306']],
      },
    ],
  },

  /* ------------------------------ 1. Introduction ------------------------------ */
  {
    id: 'srs-1',
    title: '1. Introduction',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: 'The **Intelligent Credit Card Fraud Detection System** is a sophisticated machine learning project designed to address the escalating challenges of financial security in the digital era. As electronic transactions become the primary medium of global commerce, the frequency and complexity of fraudulent activities have increased exponentially, rendering traditional rule-based detection systems largely ineffective. This project aims to bridge the gap by leveraging the power of **Deep Learning** and **Artificial Intelligence** to identify anomalous patterns within transaction data.',
      },
      {
        type: 'p',
        text: 'At its core, the project integrates a high-performance **TensorFlow** backend with a modern **FastAPI** web framework to provide near-instantaneous fraud analysis. By utilizing a comprehensive stack—ranging from **React.js** for a dynamic user experience to **Docker** and **Microsoft Azure** for enterprise-grade deployment—the system demonstrates a complete, scalable solution for real-time risk assessment. The project focuses on solving the critical problem of data imbalance and evolving fraud tactics, providing a robust tool for financial institutions to protect assets and maintain consumer trust.',
      },
    ],
  },
  {
    id: 'srs-1-1',
    title: '1.1 Purpose',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: "The primary purpose of this **Software Requirements Specification (SRS)** is to provide a comprehensive and technical blueprint for the development of the **Intelligent Credit Card Fraud Detection System**. This document explicitly defines the functional and non-functional requirements of the system, ensuring a clear understanding between the developer and the project evaluators regarding the software's capabilities.",
      },
      { type: 'p', text: 'Furthermore, this document serves to:' },
      {
        type: 'list',
        ordered: true,
        items: [
          'Detail the integration of **TensorFlow** models within a **FastAPI** environment to facilitate automated decision-making.',
          'Establish the technical standards for containerization using **Docker** and cloud orchestration via **Microsoft Azure**.',
          'Define the data flow between the **React.js** frontend and the **Firebase** database to ensure real-time fraud monitoring.',
          "Act as the foundational reference for the project's development, testing, and deployment phases throughout the final year project lifecycle.",
        ],
      },
    ],
  },
  {
    id: 'srs-1-2',
    title: '1.2 Scope',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'The **Intelligent Credit Card Fraud Detection System** is a full-stack AI solution designed to detect and prevent unauthorized financial transactions using Deep Learning. This project covers the entire lifecycle from data engineering to cloud deployment.',
      },
      { type: 'h', text: 'What the System Will Do' },
      {
        type: 'list',
        items: [
          '**Data Preprocessing:** Clean and normalize raw transaction data using **Pandas** and **NumPy**, and handle class imbalance using sampling techniques.',
          '**Real-time Classification:** Utilize a **TensorFlow** neural network to analyze incoming transaction data via **FastAPI** and categorize it as "Genuine" or "Fraudulent."',
          '**User Authentication:** Provide a secure login system for financial analysts using **Firebase Auth**.',
          '**Interactive Dashboard:** Visualize fraud trends, model performance (Accuracy, Precision, Recall), and transaction history using **React.js** and **Matplotlib**.',
          '**Automated Flagging:** Automatically store suspicious transactions in a **Firebase** real-time database for immediate review.',
          '**Containerized Deployment:** Package the entire environment into **Docker** containers for reliable execution on **Microsoft Azure**.',
        ],
      },
      { type: 'h', text: 'What the System Will Not Do' },
      {
        type: 'list',
        items: [
          '**Financial Settlement:** The system will not perform actual fund transfers or interact with banking clearinghouses.',
          "**Automatic Account Blocking:** The system will flag and alert, but it will not have the legal authority to permanently freeze a user's bank account without human intervention.",
          '**Hardware Integration:** The system will not interact with physical Point of Sale (POS) terminals or ATM hardware.',
          '**Legacy Data Support:** The system will not support outdated data formats like COBOL flat files; it strictly utilizes modern JSON or CSV structures.',
        ],
      },
      { type: 'h', text: 'Project Objectives' },
      {
        type: 'list',
        items: [
          '**High Recall Rate:** To minimize the number of fraudulent transactions that go undetected (False Negatives).',
          '**Low Latency:** To provide fraud scores in milliseconds using the asynchronous capabilities of **FastAPI**.',
          '**Scalability:** To ensure the system can handle an increasing volume of transactions through **Azure** cloud scaling.',
          '**User-Friendly Analytics:** To simplify complex ML outputs into understandable visual metrics for non-technical bank staff.',
        ],
      },
      { type: 'h', text: 'Benefits' },
      {
        type: 'list',
        items: [
          '**Reduced Financial Loss:** Helps financial institutions save billions by identifying theft before the settlement phase.',
          '**Operational Efficiency:** Automates the tedious process of manual transaction auditing.',
          '**Consistency:** Unlike human auditors, the machine learning model applies the same logic 24/7 without fatigue.',
          '**Proactive Security:** Adapts to new fraud patterns more quickly than traditional rule-based firewalls.',
        ],
      },
    ],
  },
  {
    id: 'srs-1-3',
    title: '1.3 Definitions, Acronyms, and Abbreviations.',
    level: 2,
    blocks: [
      {
        type: 'table',
        head: ['Term', 'Definition'],
        rows: [
          [
            'SRS',
            '**Software Requirements Specification**: A document that describes what the software will do and how it will be expected to perform.',
          ],
          [
            'ML',
            '**Machine Learning**: A branch of AI focused on building systems that learn from data to improve performance on a specific task.',
          ],
          [
            'ANN',
            '**Artificial Neural Network**: A computational model inspired by the human brain, implemented here via TensorFlow for fraud classification.',
          ],
          [
            'API',
            '**Application Programming Interface**: A set of protocols (FastAPI) used for building and integrating application software.',
          ],
          [
            'FastAPI',
            'A modern, high-performance web framework for building APIs with Python based on standard Python type hints.',
          ],
          [
            'TensorFlow',
            'An open-source library developed by Google for numerical computation and large-scale machine learning.',
          ],
          [
            'React.js',
            "A JavaScript library for building user interfaces, used for the project's frontend dashboard.",
          ],
          [
            'Firebase',
            'A Google-backed platform that provides backend services like real-time databases (Firestore) and authentication.',
          ],
          [
            'Docker',
            'An open-source platform that automates the deployment of applications inside software containers.',
          ],
          [
            'Azure',
            '**Microsoft Azure**: A cloud computing service for testing, deploying, and managing applications through Microsoft-managed data centers.',
          ],
          [
            'JSON',
            '**JavaScript Object Notation**: A lightweight data-interchange format used for communication between the React frontend and FastAPI backend.',
          ],
          [
            'SMOTE',
            '**Synthetic Minority Over-sampling Technique**: A statistical technique for increasing the number of fraud cases in a dataset in a balanced way.',
          ],
          [
            'CI/CD',
            '**Continuous Integration and Continuous Deployment**: A method to frequently deliver apps to customers by introducing automation into the stages of app development.',
          ],
        ],
      },
    ],
  },
  {
    id: 'srs-1-4',
    title: '1.4 References',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'This section lists the documents, libraries, and research papers that provide the theoretical and technical foundation for the **Intelligent Credit Card Fraud Detection System**.',
      },
      { type: 'h', text: '1.3.1 Technical Documentation' },
      {
        type: 'list',
        items: [
          '**FastAPI Documentation:** https://fastapi.tiangolo.com/ - Used for designing the asynchronous backend and API endpoints.',
          '**TensorFlow API Reference:** https://www.tensorflow.org/api_docs - Reference for building, training, and deploying Deep Learning models.',
          '**React.js Documentation:** https://react.dev/ - Reference for building the component-based frontend dashboard.',
          '**Firebase Documentation:** https://firebase.google.com/docs - Used for integrating real-time databases and user authentication.',
          '**Microsoft Azure Documentation:** https://learn.microsoft.com/en-us/azure/ - Reference for cloud hosting and container orchestration.',
          '**Docker Documentation:** https://docs.docker.com/ - Technical guide for containerization and image management.',
        ],
      },
    ],
  },
  {
    id: 'srs-1-5',
    title: '1.5 Overview',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'This document provides a comprehensive roadmap for developing an AI-driven security platform. It details the integration of **TensorFlow** and **FastAPI** for real-time fraud analysis and classification. The technical framework covers the full stack, including a **React.js** interface, **Firebase** data management, and **Docker** deployment on **Azure**. Functional and non-functional requirements are clearly defined to ensure system accuracy, speed, and reliability. Ultimately, this SRS serves as the primary technical guide for building, testing, and scaling the project.',
      },
    ],
  },

  /* -------------------------- 2. The Overall Description -------------------------- */
  {
    id: 'srs-2',
    title: '2. The Overall Description',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: 'The system is a distributed AI application that identifies fraudulent credit card transactions by processing real-time data through a trained **TensorFlow** deep learning model. It utilizes a high-performance **FastAPI** backend to bridge the gap between complex machine learning algorithms and a responsive **React.js** web dashboard. The architecture is fully containerized using **Docker**, ensuring seamless scalability and reliable hosting within the **Microsoft Azure** cloud environment. By integrating **Firebase** for live data storage, the system provides a robust, end-to-end solution for modern financial risk management.',
      },
    ],
  },
  {
    id: 'srs-2-1',
    title: '2.1 Product Perspective',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'The Intelligent Credit Card Fraud Detection System is a standalone software application, but it operates within a broader ecosystem of external entities (financial networks), backend infrastructure (data storage), and cloud services. It acts as an intermediary intelligent layer that receives transaction data and provides instantaneous classification scores to minimize risk.',
      },
      {
        type: 'p',
        text: 'The system relies on specific software interfaces: **FastAPI** for communicating between the frontend and the model, **Firebase** for handling user data, and **Microsoft Azure** for the computational environment.',
      },
      { type: 'h', text: 'System Architecture Diagram' },
      {
        type: 'p',
        text: 'The following diagram illustrates how the component parts (TensorFlow, React, FastAPI, Docker, and Azure) interconnect and interact with the primary users (Admins).',
      },
      {
        type: 'figure',
        src: systemArchitecture,
        caption: 'System Architecture Diagram',
        alt: 'Flowchart: card transactions (POS, online, ATM) go to data preprocessing (cleaning, feature engineering), then to the machine learning model (fraud detection engine). The model splits them into legitimate transactions, which are approved, and fraudulent transactions, which lead to block, alert admin or notify customer. Model training from historical data and a feedback loop feeds both outcomes.',
      },
    ],
  },
  {
    id: 'srs-2-2',
    title: '2.2 Product Functions',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'The system provides several core capabilities that allow it to process data, identify fraud, and manage users. These functions are categorized into three main phases:',
      },
      { type: 'h', text: '2.2.1 Data Processing and Model Management' },
      {
        type: 'list',
        items: [
          '**Data Preprocessing:** The system **shall** utilize NumPy and Pandas to clean, scale, and transform raw transaction data into a format compatible with the neural network.',
          '**Model Training & Evaluation:** The system **shall** use TensorFlow to train the detection model and generate performance metrics (Accuracy, Recall, Precision) for review.',
          '**Real-time Inference:** The backend **shall** load the pre-trained model to provide instant fraud probability scores for incoming transaction requests.',
        ],
      },
      { type: 'h', text: '2.2.2 User and Alert Management' },
      {
        type: 'list',
        items: [
          '**Authentication:** The system **shall** manage secure user login and session handling via Firebase Authentication.',
          '**Automated Flagging:** Transactions identified as having a high probability of fraud **shall** be automatically stored in the Firebase database for analyst review.',
          '**Transaction Logging:** The system **shall** maintain a searchable history of all analyzed transactions and their corresponding fraud scores.',
        ],
      },
      { type: 'h', text: '2.2.3 Monitoring and Visualization' },
      {
        type: 'list',
        items: [
          '**Interactive Dashboard:** The React frontend **shall** provide a visual overview of system activities, including real-time charts of fraud trends.',
          '**Model Performance Reporting:** The system **shall** display visual metrics such as Confusion Matrices and ROC-AUC curves using Matplotlib to help analysts understand model reliability.',
        ],
      },
    ],
  },
  {
    id: 'srs-2-3',
    title: '2.3 User Characteristics',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'The system is primarily designed for **Fraud Analysts** who possess a basic understanding of financial data and require a simplified dashboard to monitor and validate suspicious transactions. **System Administrators** with technical expertise manage the model lifecycle, including retraining the TensorFlow engine and overseeing the Azure cloud infrastructure. Both user groups benefit from an intuitive React-based interface that translates complex machine learning probabilities into actionable insights. No deep programming knowledge is required for daily operations, though administrators should be familiar with Docker and Firebase management.',
      },
    ],
  },
  {
    id: 'srs-2-4',
    title: '2.4 General Constraints',
    level: 2,
    blocks: [
      {
        type: 'table',
        head: ['Category', 'Constraint'],
        rows: [
          [
            'Connectivity',
            'The system requires a continuous internet connection to communicate with **Firebase** and **Azure** services.',
          ],
          [
            'Data Privacy',
            'The system must not store personally identifiable information (PII) like full names or raw credit card numbers in plain text.',
          ],
          [
            'Language',
            'All backend logic must be implemented in **Python 3.12+** to ensure compatibility with the latest **FastAPI** and **TensorFlow** features.',
          ],
          [
            'Database Size',
            'The system is constrained by the free-tier limits of **Firebase Firestore** unless upgraded for higher transaction volumes.',
          ],
          [
            'Model Size',
            'The trained **TensorFlow** model file must be optimized (compressed) to stay within the memory limits of a standard **Docker** container.',
          ],
          [
            'Deployment',
            'The application must be deployed on **Microsoft Azure**, restricting the infrastructure to Azure-specific tools and services.',
          ],
          [
            'Browser Support',
            'The **React.js** frontend must be compatible with modern browsers (Chrome, Firefox, Edge, and Safari).',
          ],
          [
            'Response Time',
            'The end-to-end fraud prediction must occur within **2 seconds** to maintain a positive user experience.',
          ],
        ],
      },
    ],
  },
  {
    id: 'srs-2-5',
    title: '2.5 Assumptions and Dependencies',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: "This section describes the factors that are assumed to be true for the project's success and the external elements the system relies upon to function correctly.",
      },
      { type: 'h', text: '2.5.1 Assumptions' },
      {
        type: 'list',
        items: [
          '**Data Consistency:** It is assumed that the historical transaction data used for training (e.g., the Kaggle dataset) is representative of real-world fraudulent patterns.',
          '**Feature Availability:** It is assumed that all necessary transaction features (Amount, Time, V1-V28 PCA components) will be provided by the frontend in a valid JSON format.',
          '**Model Accuracy:** It is assumed that the **TensorFlow** model will achieve a Recall rate of at least 80% to be considered viable for fraud detection.',
          '**User Competency:** It is assumed that the Fraud Analysts using the **React** dashboard have a basic understanding of financial metrics and fraud indicators.',
        ],
      },
      { type: 'h', text: '2.5.2 Dependencies' },
      {
        type: 'list',
        items: [
          '**Cloud Infrastructure:** The system is entirely dependent on the availability of **Microsoft Azure** services (App Service and Container Registry) for hosting.',
          '**Third-Party Services:** The application relies on **Firebase** for real-time database updates and secure user authentication; any downtime in Firebase will affect system access.',
          '**Internet Connectivity:** As a cloud-native application, both the **FastAPI** backend and **React** frontend require a stable internet connection to communicate.',
          '**Docker Environment:** The system depends on **Docker Desktop** (locally) and **Azure Container Instances** (in production) to manage the Python environment and dependencies.',
          '**Library Compatibility:** The project depends on the continued support and compatibility of specific Python libraries, including **TensorFlow 2.15+**, **FastAPI**, and **Scikit-learn**.',
        ],
      },
    ],
  },

  /* --------------------------- 3. Specific Requirements --------------------------- */
  {
    id: 'srs-3',
    title: '3. Specific Requirements',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: 'This section details the specific interfaces and requirements that ensure the **Intelligent Credit Card Fraud Detection System** functions correctly and meets the needs of its users.',
      },
    ],
  },
  {
    id: 'srs-3-1',
    title: '3.1 External Interface Requirements',
    level: 2,
    blocks: [
      { type: 'h', text: '3.1.1 User Interface (UI)' },
      {
        type: 'list',
        items: [
          'The system **shall** provide a responsive, browser-based dashboard developed using **React.js**.',
          'The UI **shall** include a "Predict" form where users can manually input transaction features to receive an instant classification.',
          'The dashboard **shall** display real-time data visualizations (charts and graphs) representing fraud trends and model performance.',
          'All error messages (e.g., "Invalid Input" or "Authentication Failed") **shall** be displayed in clear, human-readable pop-up notifications.',
        ],
      },
      { type: 'h', text: '3.1.2 Hardware Interface' },
      {
        type: 'list',
        items: [
          'The system **shall** operate on standard cloud hardware (Azure Virtual Machines) with a minimum requirement of **4GB RAM** and **2 vCPUs** to support TensorFlow computations.',
          'The client-side hardware **shall** require a standard input device (keyboard/mouse) and a monitor with a minimum resolution of **1280x720** for the dashboard display.',
        ],
      },
      { type: 'h', text: '3.1.3 Software Interface' },
      {
        type: 'list',
        items: [
          '**Operating System:** The backend **shall** run on Linux-based environments within **Docker** containers.',
          '**Database:** The system **shall** interface with **Firebase Firestore** via the Firebase Admin SDK for data persistence.',
          '**Machine Learning:** The **FastAPI** backend **shall** interface with **TensorFlow** models saved in .h5 or SavedModel formats.',
          '**Cloud Platform:** The system **shall** utilize **Microsoft Azure** for container registry and hosting services.',
        ],
      },
      { type: 'h', text: '3.1.4 Communication Interface' },
      {
        type: 'list',
        items: [
          'The system **shall** use **RESTful API** protocols for communication between the React frontend and FastAPI backend.',
          'All data exchange **shall** be formatted in **JSON** (JavaScript Object Notation).',
          'The system **shall** use **HTTPS** for secure data transmission and **WebSockets** (if necessary) for real-time dashboard updates.',
        ],
      },
    ],
  },
  {
    id: 'srs-3-2',
    title: '3.2 Functional Requirements',
    level: 2,
    blocks: [
      { type: 'h', text: '3.2.1 Transaction Classification' },
      {
        type: 'list',
        items: [
          {
            text: '**Input:** A JSON object containing transaction features (e.g., V1, V2, …, V28), transaction amount, and timestamp.',
            items: [
              'Input can be via manual entry on the **React** dashboard or an API call to the **FastAPI** endpoint.',
            ],
          },
          {
            text: '**Processing:**',
            items: [
              'The system normalizes the "Amount" and "Time" features using a pre-saved StandardScaler object.',
              'The data is fed into the loaded **TensorFlow** neural network for inference.',
              'The model calculates a fraud probability score.',
            ],
          },
          {
            text: '**Output:** A classification result: 0 (Genuine) or 1 (Fraudulent).',
            items: ['A confidence percentage (e.g., "98% probability of fraud").'],
          },
          {
            text: '**Error Handling:**',
            items: [
              '**Invalid Data Type:** If a user enters a string in a numeric field, the system shall return a 422 Unprocessable Entity error.',
              '**Missing Features:** If any of the required Vn features are missing, the system shall block the request and prompt the user to "Fill all required fields."',
            ],
          },
        ],
      },
      { type: 'h', text: '3.2.2 User Authentication & Access Control' },
      {
        type: 'list',
        items: [
          {
            text: '**Input:** User email and password entered via the **React** login page.',
            items: [],
          },
          {
            text: '**Processing:**',
            items: [
              'The system forwards credentials to **Firebase Authentication**.',
              'On success, Firebase returns a **JWT (JSON Web Token)**.',
            ],
          },
          {
            text: '**Output:** Grant access to the dashboard and store the user session.',
            items: ["Display the analyst's profile name on the sidebar."],
          },
          {
            text: '**Error Handling:**',
            items: [
              '**Authentication Failure:** If credentials are incorrect, the system shall display "Invalid Username or Password" without revealing which field was incorrect (for security).',
              '**Expired Session:** If the JWT expires, the system shall automatically redirect the user to the login page.',
            ],
          },
        ],
      },
      { type: 'h', text: '3.2.3 Data Persistence & Logging' },
      {
        type: 'list',
        items: [
          {
            text: "**Input:** The raw transaction data, the calculated fraud score, and the analyst's ID.",
            items: [],
          },
          {
            text: '**Processing:**',
            items: [
              'The system maps the data to a predefined document schema.',
              'Asynchronously writes the record to the **Firebase Firestore** database.',
            ],
          },
          {
            text: '**Output:** A confirmation flag sent back to the UI: "Transaction Logged Successfully."',
            items: [],
          },
          {
            text: '**Error Handling:**',
            items: [
              '**Database Timeout:** If Firebase is unreachable, the system shall cache the log locally and retry the connection three times before alerting the user: "Database connection failed; logging queued."',
            ],
          },
        ],
      },
      { type: 'h', text: '3.2.4 Analytics & Performance Monitoring' },
      {
        type: 'list',
        items: [
          {
            text: '**Input:** A request from the admin to "Generate Model Report" using the current test dataset.',
            items: [],
          },
          {
            text: '**Processing:**',
            items: [
              'The system runs the model against a batch of labeled test data.',
              'Calculates metrics using **Scikit-learn** (Precision, Recall, F1-Score).',
              'Generates a Confusion Matrix image using **Matplotlib**.',
            ],
          },
          {
            text: '**Output:** A visual dashboard in **React** displaying interactive graphs and the ROC-AUC curve.',
            items: [],
          },
          {
            text: '**Error Handling:**',
            items: [
              '**Zero Division Error:** If the dataset contains no fraud samples, the system shall catch the calculation error and display "Insufficient data for metric generation" instead of crashing.',
            ],
          },
        ],
      },
      { type: 'h', text: '3.2.5 Real-Time Alerting' },
      {
        type: 'list',
        items: [
          {
            text: '**Input:** A classification output that exceeds the user-defined threshold (e.g., Score > 0.7).',
            items: [],
          },
          {
            text: '**Processing:**',
            items: ['The backend triggers a high-priority flag in the Firestore database.'],
          },
          {
            text: '**Output:** A red visual notification on the React Dashboard and an entry in the "Recent Fraudulent Activity" list.',
            items: [],
          },
          {
            text: '**Error Handling:**',
            items: [
              '**Threshold Overflow:** If the threshold is set to a value outside the 0-1 range, the system shall default back to 0.5 and log a "Configuration Warning."',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'srs-3-3',
    title: '3.3 Use Cases',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'This section contains use cases of the Intelligent Credit Card Fraud Detection Using Machine Learning system.',
      },
      { type: 'h', text: '3.3.1 Use Case #1: Real-Time Transaction Classification' },
      {
        type: 'table',
        head: ['Field', 'Description'],
        rows: [
          ['Use Case ID', 'UC-01'],
          ['Use Case Name', 'Detect Fraudulent Transaction'],
          ['Primary Actor', 'Fraud Analyst / External API Client'],
          [
            'Description',
            'The system receives transaction details, processes them through the AI model, and returns a fraud probability score.',
          ],
          [
            'Pre-conditions',
            '1. The user is authenticated.\n2. The TensorFlow model is successfully loaded into the FastAPI backend memory.',
          ],
          [
            'Post-conditions',
            '1. The transaction is classified as Genuine or Fraud.\n2. The result is saved in the Firebase database.\n3. The UI is updated with the risk status.',
          ],
        ],
      },
      { type: 'h', text: '3.3.2 Use Case #2: Generate Model Performance Report' },
      {
        type: 'table',
        head: ['Field', 'Description'],
        rows: [
          ['Use Case ID', 'UC-02'],
          ['Use Case Name', 'Generate Model Performance Analytics'],
          ['Primary Actor', 'System Administrator / Data Scientist'],
          [
            'Description',
            'The system runs the current model against a reserved test dataset to calculate performance metrics (Accuracy, Recall, Precision) and visualize them.',
          ],
          [
            'Pre-conditions',
            '1. The user has "Admin" level permissions.\n2. A labeled test dataset is available in the system storage.',
          ],
          [
            'Post-conditions',
            '1. A visual report (Confusion Matrix and ROC Curve) is rendered on the dashboard.\n2. Metrics are logged to track model "drift" over time.',
          ],
        ],
      },
    ],
  },
  {
    id: 'srs-3-4',
    title: '3.4 Classes / Objects',
    level: 2,
    blocks: [
      {
        type: 'p',
        text: 'This section contains major classes of the Intelligent Credit Card Fraud Detection Using Machine Learning system.',
      },
      {
        type: 'table',
        head: [
          'Class Name',
          'Description',
          'Attributes (Data)',
          'Methods (Behaviors)',
          'Example Object',
        ],
        rows: [
          [
            'User',
            'Represents the system operator (Analyst/Admin).',
            'userID, email, role, lastLogin',
            'login(), logout(), updateProfile()',
            'Analyst_John',
          ],
          [
            'Transaction',
            'Represents the raw data of a single credit card swipe.',
            'transactionID, amount, time, vFeatures[]',
            'validateData(), formatForModel(), saveToFirebase()',
            'TXN_99821',
          ],
          [
            'FraudModel',
            'The wrapper for the TensorFlow neural network.',
            'modelPath, version, threshold, lastTrained',
            'loadModel(), predict(data), evaluate()',
            'TF_Model_v2.1',
          ],
          [
            'Prediction',
            'The result generated by the model for a specific transaction.',
            'predictionID, probabilityScore, isFraud, timestamp',
            'generateReport(), flagHighRisk()',
            'Result_HighRisk_01',
          ],
          [
            'DatabaseManager',
            'Handles communication with Firebase.',
            'dbURL, connectionStatus, apiKey',
            'writeRecord(), fetchHistory(), deleteLog()',
            'Firebase_Connector',
          ],
          [
            'AlertSystem',
            'Manages notifications for high-risk activities.',
            'alertID, severity, message',
            'sendEmail(), pushToDashboard()',
            'Urgent_Fraud_Alert',
          ],
        ],
      },
    ],
  },
  {
    id: 'srs-3-5',
    title: '3.5 Non-Functional Requirements',
    level: 2,
    blocks: [
      { type: 'p', text: 'Non-Functional requirements are.' },
      { type: 'h', text: '3.5.1 Performance' },
      {
        type: 'table',
        head: nfrHead('Metric'),
        rows: [
          [
            'P-1',
            'Response Latency',
            'The system **shall** process a single transaction and return a fraud probability score in less than **500 milliseconds** under normal load.',
          ],
          [
            'P-2',
            'Throughput',
            'The **FastAPI** backend must be capable of handling at least **100 concurrent requests** per second without a significant increase in latency.',
          ],
          [
            'P-3',
            'Model Inference Speed',
            'The **TensorFlow** model inference time (the time taken for the neural network to calculate a result) must not exceed **100 milliseconds**.',
          ],
          [
            'P-4',
            'Resource Utilization',
            'The application **shall** be optimized to run within a **Docker** container using no more than **2GB of RAM** during peak inference periods.',
          ],
          [
            'P-5',
            'Scalability',
            'The system **shall** utilize **Azure Auto-scaling** to spin up additional container instances if CPU utilization exceeds **70%** for more than 5 minutes.',
          ],
          [
            'P-6',
            'Database Latency',
            'Read/Write operations to **Firebase Firestore** (logging transactions) must be completed within **200 milliseconds** to ensure the UI remains responsive.',
          ],
          [
            'P-7',
            'Frontend Load Time',
            'The **React.js** dashboard must achieve a "Time to Interactive" (TTI) of less than **3 seconds** on a standard broadband connection.',
          ],
          [
            'P-8',
            'Accuracy Threshold',
            'While accuracy is a functional goal, the performance of the model must maintain a **Precision score > 0.80** and **Recall score > 0.85** to be considered operationally performant.',
          ],
        ],
      },
      { type: 'h', text: '3.5.2 Reliability' },
      { type: 'table', head: nfrHead('Attribute'), rows: reliabilityRows },
      { type: 'h', text: '3.5.3 Availability' },
      { type: 'table', head: nfrHead('Attribute'), rows: reliabilityRows },
      { type: 'h', text: '3.5.4 Security' },
      {
        type: 'table',
        head: nfrHead('Security Category'),
        rows: [
          [
            'S-1',
            'Authentication',
            'The system **shall** enforce multi-factor authentication (MFA) via **Firebase Auth** for all Administrative accounts to prevent unauthorized access.',
          ],
          [
            'S-2',
            'Authorization',
            'The system **shall** implement **Role-Based Access Control (RBAC)**. Standard analysts may only view and submit transactions, while only "Admins" can view system-wide performance metrics.',
          ],
          [
            'S-3',
            'Data Encryption (In Transit)',
            'All communications between the **React** frontend, **FastAPI** backend, and **Firebase** must be encrypted using **TLS 1.2 or higher (HTTPS)**.',
          ],
          [
            'S-4',
            'Data Encryption (At Rest)',
            'Sensitive configuration keys and database credentials **shall** be stored using **Azure Key Vault** and never hardcoded in the source code.',
          ],
          [
            'S-5',
            'Input Sanitization',
            'The **FastAPI** backend **shall** use Pydantic models to sanitize all incoming JSON payloads, protecting the system against **SQL Injection** and **Cross-Site Scripting (XSS)**.',
          ],
          [
            'S-6',
            'API Security',
            'All backend endpoints **shall** require a valid **JWT (JSON Web Token)** issued by Firebase. Requests without a valid token shall be rejected with an HTTP 401 Unauthorized error.',
          ],
          [
            'S-7',
            'Audit Logging',
            'Every sensitive action (login attempts, model retraining, data deletions) **shall** be logged with a timestamp and User ID in an immutable Firebase collection.',
          ],
          [
            'S-8',
            'CORS Policy',
            'The backend **shall** implement a strict **Cross-Origin Resource Sharing (CORS)** policy, only allowing requests from the official registered domain of the React frontend.',
          ],
        ],
      },
      { type: 'h', text: '3.5.5 Maintainability' },
      {
        type: 'table',
        head: nfrHead('Category'),
        rows: [
          [
            'M-1',
            'Modular Design',
            'The system **shall** follow a decoupled architecture, allowing the **TensorFlow** model to be updated without modifying the **React** frontend.',
          ],
          [
            'M-2',
            'Code Documentation',
            'All backend Python code **shall** follow **PEP 8** standards and include Docstrings for every API endpoint and ML function.',
          ],
          [
            'M-3',
            'Containerization',
            'The system **shall** use **Docker**, ensuring that the development, testing, and production environments are identical and easily reproducible.',
          ],
          [
            'M-4',
            'Logging & Diagnostics',
            'The system **shall** implement centralized logging via **Azure Monitor**, allowing developers to identify and debug errors within minutes.',
          ],
          [
            'M-5',
            'Automated Testing',
            'The backend **shall** include a suite of unit tests (using pytest) covering at least **80%** of the core classification logic.',
          ],
          [
            'M-6',
            'Version Control',
            'All source code and model weights **shall** be version-controlled using **Git**, with distinct branches for development and production.',
          ],
        ],
      },
      { type: 'h', text: '3.5.6 Portability' },
      {
        type: 'table',
        head: nfrHead('Category'),
        rows: [
          [
            'PO-1',
            'Platform Independence',
            'The backend **shall** be developed using **Python**, ensuring it can run on any OS (Windows, Linux, macOS) that supports the Python runtime.',
          ],
          [
            'PO-2',
            'Containerization',
            'The system **shall** be packaged into **Docker images**, allowing the entire environment—including specific versions of **TensorFlow** and **FastAPI**—to be deployed instantly on any cloud provider.',
          ],
          [
            'PO-3',
            'Database Portability',
            "By using **Firebase** (a cloud-hosted NoSQL DB), the application code remains independent of the local machine's storage hardware.",
          ],
          [
            'PO-4',
            'Web Compatibility',
            'The **React.js** frontend **shall** be optimized for cross-browser compatibility, functioning identically on Chrome, Firefox, Safari, and Edge.',
          ],
          [
            'PO-5',
            'Cloud Agnostic Logic',
            'Core logic **shall** avoid proprietary Azure-only libraries where possible, allowing the system to be migrated to **AWS** or **Google Cloud** with only minor configuration changes.',
          ],
        ],
      },
    ],
  },
  {
    id: 'srs-3-6',
    title: '3.6 Inverse Requirements',
    level: 2,
    blocks: [
      { type: 'p', text: 'The following requirements are explicitly NOT part of the system.' },
      {
        type: 'p',
        text: 'Inverse requirements define the **limitations, constraints, and conditions** under which the system must operate rather than what it directly does.',
      },
      { type: 'h', text: '1. Performance Constraints' },
      {
        type: 'list',
        items: [
          'The system must process each transaction within **≤ 2 seconds** (real-time requirement)',
          'FastAPI APIs should handle **high concurrent requests** efficiently',
          'Model inference must be optimized for **low latency**',
        ],
      },
      { type: 'h', text: '2. Scalability Requirements' },
      {
        type: 'list',
        items: [
          'The system must support **horizontal scaling** using **Docker containers**',
          {
            text: 'Deployment on cloud (**Microsoft Azure**) should allow:',
            items: ['Auto-scaling', 'Load balancing'],
          },
          'Must handle **millions of transactions per day**',
        ],
      },
      { type: 'h', text: '3. Availability & Reliability' },
      {
        type: 'list',
        items: [
          'System uptime must be **≥ 99.9%**',
          {
            text: 'Must ensure **fault tolerance** in case of:',
            items: ['Server failure', 'Network issues'],
          },
          'Firebase and backend services should ensure **data consistency**',
        ],
      },
      { type: 'h', text: '4. Security Requirements' },
      {
        type: 'list',
        items: [
          'All APIs must use **HTTPS (SSL/TLS encryption)**',
          {
            text: 'Sensitive data (card details) must be:',
            items: ['Encrypted', 'Masked where necessary'],
          },
          'Authentication handled via **Firebase Authentication**',
          'Must comply with financial security standards (e.g., PCI guidelines)',
        ],
      },
      { type: 'h', text: '5. Data Privacy Constraints' },
      {
        type: 'list',
        items: [
          'User data must not be exposed to unauthorized access',
          'Must follow **data protection regulations**',
          'Logs should not store sensitive information like full card numbers',
        ],
      },
      { type: 'h', text: '6. Compatibility Requirements' },
      {
        type: 'list',
        items: [
          'Backend must support latest **Python version**',
          'ML models must be compatible with **TensorFlow latest release**',
          'Frontend must run on modern browsers (Chrome, Edge, Firefox)',
        ],
      },
      { type: 'h', text: '7. Maintainability' },
      {
        type: 'list',
        items: [
          {
            text: 'Code should be modular:',
            items: ['FastAPI services separated from ML modules'],
          },
          'Easy model updates without affecting the whole system',
          'Docker ensures consistent environments across development & production',
        ],
      },
      { type: 'h', text: '8. Deployment Constraints' },
      {
        type: 'list',
        items: [
          'System must be containerized using **Docker**',
          'Must be deployable on **Microsoft Azure** cloud platform',
          'CI/CD pipelines should support automated deployment',
        ],
      },
      { type: 'h', text: '9. Accuracy Requirements' },
      {
        type: 'list',
        items: [
          {
            text: 'Fraud detection model should achieve:',
            items: [
              'High precision (reduce false positives)',
              'High recall (detect maximum fraud cases)',
            ],
          },
          'Continuous retraining required to maintain performance',
        ],
      },
      { type: 'h', text: '10. Logging & Monitoring' },
      {
        type: 'list',
        items: [
          {
            text: 'System must maintain logs for:',
            items: ['Transactions', 'Predictions', 'Errors'],
          },
          {
            text: 'Monitoring tools (Azure Monitor) should track:',
            items: ['API performance', 'System health'],
          },
        ],
      },
      { type: 'h', text: '11. Usability Requirements' },
      {
        type: 'list',
        items: [
          {
            text: 'React frontend must provide:',
            items: ['Simple dashboard', 'Clear fraud alerts'],
          },
          'Admin interface should be easy to navigate',
        ],
      },
      { type: 'h', text: '12. Data Handling Constraints' },
      {
        type: 'list',
        items: [
          {
            text: 'Must efficiently handle:',
            items: ['Large datasets (via Pandas)'],
          },
          'Should avoid memory overload during processing',
          'Batch processing allowed for training phase',
        ],
      },
    ],
  },

  /* ----------------------------- 4. Analysis Models ----------------------------- */
  {
    id: 'srs-4',
    title: '4. Analysis Models',
    level: 1,
    blocks: [],
  },
  {
    id: 'srs-4-1',
    title: '4.1 Sequence Diagram',
    level: 2,
    blocks: [
      {
        type: 'figure',
        src: sequenceDiagram,
        caption: 'Sequence Diagram',
        alt: 'Sequence diagram between the user (customer), React frontend, FastAPI backend, TensorFlow model, Firebase database and notification service: 1 initiate transaction, 2 send transaction request, 3 store transaction data, 4 request prediction with preprocessed data, 5 fraud score returned, 6 decision (approve, flag or block), 7 response with the decision, 8 show result to user, 9 send alert or notification if needed, 10 store feedback for model training.',
      },
    ],
  },
  {
    id: 'srs-4-2',
    title: '4.2 Data Flow Diagram DFD (Context Diagram)',
    level: 2,
    blocks: [
      { type: 'h', text: 'Level 0,1' },
      {
        type: 'figure',
        src: dataFlowDiagram,
        caption: 'DFD Level 0 (context diagram) and Level 1 (detailed diagram)',
        alt: 'Level 0: the card holder sends a transaction request to the Intelligent Card Fraud Detection System (FastAPI, ML and Firebase), which returns a response: approve, block or alert. Level 1: the card holder uses the React frontend, which sends an API request to the FastAPI backend; the backend stores data in the Firebase database and passes the transaction to data processing (Pandas, NumPy), then to the ML model (TensorFlow), which also fetches historical data, then to the decision engine. The decision engine returns a response to the frontend and leads to approve, flag for review or block, all of which go to the notification system (Firebase alerts), which reaches the card holder and links back to the database.',
      },
    ],
  },
  {
    id: 'srs-4-3',
    title: '4.3 State Transition Diagram',
    level: 2,
    blocks: [
      {
        type: 'figure',
        src: stateTransitionDiagram,
        caption: 'State Transition Diagram (STD)',
        alt: 'State transition diagram: start, idle state (system waiting), transaction initiated, transaction received (React to FastAPI), data preprocessing (Pandas, NumPy), fraud analysis (TensorFlow model), decision state (evaluate fraud score). From the decision state: legitimate (score below threshold 1) leads to approve transaction; suspicious (score between thresholds) leads to flag for review; fraudulent (score above threshold 2) leads to block transaction. All three lead to send response via FastAPI to React, then notify user or admin (Firebase), then store transaction (Firebase DB), which returns to the idle state or goes to feedback for model training and then end.',
      },
    ],
  },

  /* ------------------------- Change Management Process ------------------------- */
  {
    id: 'srs-change',
    title: 'Change Management Process',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: 'The Change Management Process ensures that any modifications to the **Intelligent Credit Card Fraud Detection System**—whether they are code updates, new machine learning models, or infrastructure shifts—are handled systematically to minimize risk and prevent service interruptions.',
      },
      {
        type: 'table',
        head: ['Phase', 'Activity', 'Responsible Party'],
        rows: [
          [
            '1. Submission',
            'A formal Change Request (CR) is logged, detailing the reason (e.g., "Model drift detected" or "New security patch").',
            'Analyst / Developer',
          ],
          [
            '2. Impact Analysis',
            'The technical lead evaluates how the change affects system performance, security, and the **Azure** budget.',
            'Project Manager / Tech Lead',
          ],
          [
            '3. Approval',
            'The request is reviewed. For minor bugs, approval is automatic; for structural changes, the Change Advisory Board (CAB) must sign off.',
            'Stakeholders',
          ],
          [
            '4. Implementation',
            'The change is developed in a separate **Git branch** and containerized using **Docker**.',
            'Developer',
          ],
          [
            '5. Verification',
            'The new build undergoes Unit Testing (Pytest) and User Acceptance Testing (UAT).',
            'QA Team',
          ],
          [
            '6. Deployment',
            'The update is pushed to production via a **Blue-Green deployment** on Azure to ensure zero downtime.',
            'DevOps Engineer',
          ],
        ],
      },
    ],
  },
]
