import axios from "axios";

const backendBaseURL = (() => {
  try {
    const origin = window.location.origin;
    if (origin.startsWith('http')) {
      return origin.replace(/:\d+$/, ':8081/');
    }
    // fallback to your public IP if origin isn't valid
    return 'http://103.174.87.5:8081/';
  } catch {
    return 'http://103.174.87.5:8081/';
  }
})();

const apiService = {
    url: backendBaseURL,
  api: axios.create({
    baseURL: backendBaseURL,
    headers: {
      'Authorization': `Bearer ${sessionStorage.getItem('token')}`
    }
  })
  ,
  get(endpoint){
    return axios.get(`${this.url}${endpoint}`)
  },
  postlogin(endpoint, data) {
    return axios.post(`${this.url}${endpoint}`, data)
  },
  post(endpoint, data) {
    return axios.post(`${this.url}${endpoint}`, data,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },
  getdata(endpoint) {
  console.log(`📡 API Call: GET ${this.url}${endpoint}`);
  
  return axios.get(`${this.url}${endpoint}`, {
    headers: {
      "Authorization": `Bearer ${sessionStorage.getItem('token')}`
    }
  })
  .then(response => {
    console.log(`✅ Success: GET ${endpoint}`, response.status);
    return response;
  })
  .catch(error => {
    console.error(`❌ Error: GET ${endpoint}`);
    
    if (error.response) {
      // Server responded with error status (4xx, 5xx)
      console.error('Response Error:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers
      });
      
      // Customize error message based on status
      switch (error.response.status) {
        case 401:
          error.message = 'Unauthorized - Token expired or invalid';
          // Optional: Clear token and redirect to login
          // sessionStorage.removeItem('token');
          // window.location.href = '/login';
          break;
        case 403:
          error.message = 'Forbidden - Access denied';
          break;
        case 404:
          error.message = 'Data not found for this request';
          break;
        case 500:
          error.message = 'Internal server error';
          break;
        case 503:
          error.message = 'Service unavailable';
          break;
        default:
          error.message = error.response.data?.message || `Server error: ${error.response.status}`;
      }
    } else if (error.request) {
      // Request made but no response received
      console.error('No Response Error:', error.request);
      error.message = 'No response from server - Check network connection';
    } else {
      // Error in setting up request
      console.error('Request Setup Error:', error.message);
    }
    
    // Re-throw the error so it can be caught in the calling function
    throw error;
  });
},

  getbyid(endpoint, id) {
    return axios.get(`${this.url}${endpoint}${id}`,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },
  postdata(endpoint, data) {
    return axios.post(`${this.url}${endpoint}`, data,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    }).then(response => {
      console.log('Success:', response.data);
    })
    .catch(error => {
      console.error('403 Error?', error.response.status);
      console.error('Full error:', error);
    })
  },
  putdataWithoutId(endpoint, data) {
    return axios.put(`${this.url}${endpoint}`, data, {
        headers: {
            "Authorization": `Bearer ${sessionStorage.getItem('token')}`
        }
    })
},
  putdata(endpoint, data, id) {
    return axios.put(`${this.url}${endpoint}${id}`, data,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },
  put(endpoint, data) {
    return axios.put(`${this.url}${endpoint}`, data,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },
  
  getbyusername(endpoint, username) {
    return axios.get(`${this.url}${endpoint}${username}`, {
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },

  putData(endpoint, data) {
    return axios.put(this.url + endpoint, data,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }
    })
  },

  deleteById(endpoint){
    return axios.delete(this.url+endpoint,{
      headers: {
        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
      }})
  }

  


};
export default apiService;