import type { PuzzleId } from '../engine/puzzle';
import { course4, course5, course6, course7 } from './big';
import { course2, course3 } from './cubes';
import { courseMegaminx } from './megaminx';
import { courseMirror } from './mirror';
import { coursePyra } from './pyraminx';
import { courseSkewb } from './skewb';
import { courseSquare1 } from './square1';
import type { Course } from './types';

export type { Case, Course, Stage } from './types';

/** Do mais simples ao mais longo. Os três primeiros não exigem nada antes. */
export const COURSES: Course[] = [course2, course3, coursePyra, courseSkewb, courseMirror, course4, course5, courseMegaminx, courseSquare1, course6, course7];
export const FIRST_COURSES = COURSES.slice(0, 3);
export const courseOf = (id: PuzzleId) => COURSES.find((c) => c.id === id)!;
export const getCourse = (id: string | undefined) => COURSES.find((c) => c.id === id);
