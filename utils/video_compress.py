import logging
import os
import sqlite3
import sys

logging.basicConfig(level=logging.DEBUG,
                    format='%(asctime)s - %(levelname)s - %(message)s',
                    handlers = [
                        logging.FileHandler('video_compress.log'),
                        logging.StreamHandler()
                    ]
)

original_file = sys.argv[1]
directory = '../frontend/public/images/recappie_media/'
def get_db_connection():
    conn = sqlite3.connect('../recappie.db')
    conn.row_factory = sqlite3.Row
    return conn

def check_size_reduction(original, new):
    original_size = os.path.getsize(directory+original)
    logging.debug('original: ' + str(original_size))
    new_size = os.path.getsize(directory+new)
    logging.debug('new: ' + str(new_size))
    if new_size<original_size:
        logging.debug('Smaller!')
        return True
    return False

if __name__=='__main__':
    try:
        #logging.debug(original_file)
        #logging.debug(directory)
        logging.debug(directory+original_file)
        original_no_ext = original_file.split('.')[0]
        new_file = original_no_ext + '.webm'
        command = ('ffmpeg -n -i ' + directory+original_file + ' -c:v libvpx-vp9 -b:v 1M -c:a libopus -b:a 128k ' +directory+new_file)
        logging.debug('Now trying exec on command:')
        logging.debug(command)
        os.system(command)
        reduced = check_size_reduction(original_file, new_file)
        if reduced:
            logging.debug('Reduced the size of the file')
        else:
            logging.debug('No reduction achieved :-(')
        if reduced:
            conn = get_db_connection()
            new = 'images/recappie_media/'+new_file
            orig = 'images/recappie_media/'+original_file
            conn.execute('UPDATE recappie_media SET Filepath = ? WHERE Filepath = ?', (new, orig,))
            conn.execute('UPDATE recappie_instructions_index SET Media = ? WHERE Media = ?', (new, orig,))
            conn.commit()
            logging.debug('Database updated')
            delete_command = 'rm -rf ' + directory+original_file
            logging.debug(delete_command)
            os.system(delete_command)
    except:
        logging.error('Video compression failed')






