import { defineStore } from 'pinia';
import { api, session } from '../services/secureApi.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    ready: false,
    notice: ''
  }),

  getters: {
    authenticated: state => Boolean(state.user)
  },

  actions: {
    reset(message = '') {
      session.clear();
      this.user = null;
      this.notice = message;
    },

    expire() {
      this.reset(
        'Сесію завершено. Увійдіть повторно.'
      );
    },

    async restore() {
      try {
        if (session.get()) {
          this.user = await api('/auth/me');
        }
      } catch (error) {
        if (error.status === 401) {
          this.expire();
        } else {
          throw error;
        }
      } finally {
        this.ready = true;
      }
    },

    async authenticate(mode, email, password) {
      const { token, user } = await api(
        `/auth/${mode}`,
        'POST',
        { email, password }
      );

      session.set(token);
      this.user = user;
      this.notice = '';
    },

    async logout() {
      try {
        await api('/auth/logout', 'POST');
      } catch (error) {
        if (error.status !== 401) {
          throw error;
        }
      }

      this.reset();
    }
  }
});