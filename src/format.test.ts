import {expect,it} from 'vitest'
import {phone,email,heure,median,duration} from './format'
it('masque les coordonnées',()=>{expect(phone('+41 79 123 00 12')).toBe('••••0012');expect(email('camille@example.com')).toBe('c•••@example.com')})
it('convertit UTC, heure suisse et millisecondes à Zurich',()=>{expect(heure('2027-03-28T01:30:00Z')).toBe('03:30');expect(heure('2027-03-28 03:30')).toBe('03:30');expect(heure(Date.parse('2027-03-28T01:30:00Z'))).toBe('03:30')})
it('calcule la médiane pour un effectif pair, impair et vide',()=>{expect(median([4,1,3,2])).toBe(2.5);expect(median([4,1,2])).toBe(2);expect(duration(median([]))).toBe('—')})
