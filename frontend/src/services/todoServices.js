import apiClient from "./services.js";

const TodoServices = {
  getTodos(listId) {
    return apiClient.get(`lists/${listId}/todos`);
  },

  createTodo(listId, payload) {
    return apiClient.post(`lists/${listId}/todos`, payload);
  },

  updateTodo(todoId, payload) {
    return apiClient.put(`todos/${todoId}`, payload);
  },

  deleteTodo(todoId) {
    return apiClient.delete(`todos/${todoId}`);
  },
};

export default TodoServices;
