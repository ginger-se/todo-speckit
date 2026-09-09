import apiClient from "./services.js";

const AuthServices = {
  registerUser(payload) {
    return apiClient.post("register", payload);
  },

  loginUser(payload) {
    return apiClient.post("login", payload);
  },

  logoutUser() {
    return apiClient.post("logout");
  },
};

export default AuthServices;
